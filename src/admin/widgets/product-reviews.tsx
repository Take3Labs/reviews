import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types"
import { Container, Heading, Text, Badge, Select, toast } from "@medusajs/ui"
import { Spinner } from "@medusajs/icons"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sdk } from "../lib/client"

type ReviewStatus = "pending" | "approved" | "rejected"

type Review = {
  id: string
  reviewer_name: string
  title: string
  content: string
  rating: number
  status: ReviewStatus
  created_at: string
}

type ReviewsResponse = {
  reviews: Review[]
  count: number
}

const ProductReviewsWidget = ({ data: product }: DetailWidgetProps<HttpTypes.AdminProduct>) => {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery<ReviewsResponse>({
    queryKey: ["reviews", product.id],
    queryFn: () => sdk.client.fetch(`/admin/reviews`, {
      query: { product_id: product.id }
    }),
  })

  const updateReview = useMutation({
    mutationFn: ({ reviewId, status }: { reviewId: string, status: ReviewStatus }) =>
      sdk.client.fetch(`/admin/reviews/${reviewId}`, {
        method: "POST",
        body: { status },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", product.id] })
      toast.success("Review status updated")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update review")
    }
  })

  return (
    <Container>
      <Heading level="h2" className="mb-4">
        Product Reviews
      </Heading>

      {isLoading ? (
        <div className="flex justify-center p-4">
          <Spinner className="animate-spin text-ui-fg-interactive" />
        </div>
      ) : data?.reviews && data.reviews.length > 0 ? (
        <div className="flex flex-col gap-4">
          {data.reviews.map((review) => (
            <div
              key={review.id}
              className="shadow-elevation-card-rest bg-ui-bg-component rounded-md p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <div>
                  <Text size="small" leading="compact" weight="plus">
                    {review.reviewer_name}
                  </Text>
                  <Text size="small" leading="compact" className="text-ui-fg-subtle">
                    Rating: {review.rating}/5
                  </Text>
                </div>

                <div className="flex items-center gap-2">
                  <Badge
                    color={
                      review.status === "approved" ? "green" :
                        review.status === "rejected" ? "red" : "orange"
                    }
                  >
                    {review.status}
                  </Badge>

                  <Select
                    size="small"
                    value={review.status}
                    disabled={updateReview.isPending}
                    onValueChange={(val) => updateReview.mutate({ reviewId: review.id, status: val as ReviewStatus })}
                  >
                    <Select.Trigger>
                      <Select.Value placeholder="Update Status" />
                    </Select.Trigger>
                    <Select.Content>
                      <Select.Item value="pending">Pending</Select.Item>
                      <Select.Item value="approved">Approved</Select.Item>
                      <Select.Item value="rejected">Rejected</Select.Item>
                    </Select.Content>
                  </Select>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Text size="small" leading="compact" className="text-ui-fg-subtle">
          No reviews found for this product.
        </Text>
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.after",
})

export default ProductReviewsWidget
