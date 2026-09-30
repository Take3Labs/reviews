import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PRODUCT_REVIEW_MODULE } from "../../modules/product-review"
import ProductReviewModuleService from "../../modules/product-review/service"
import { ReviewStatus } from "../../modules/product-review/models/review"

export type CreateReviewStepInput = {
  title: string
  content: string
  rating: number
  reviewer_name: string
  product_id: string
  customer_id: string
  status?: ReviewStatus
}

export const createReviewStep = createStep(
  "create-review",
  async (input: CreateReviewStepInput, { container }) => {
    const service: ProductReviewModuleService = container.resolve(
      PRODUCT_REVIEW_MODULE
    )

    const review = await service.createReviews({
      title: input.title,
      content: input.content,
      rating: input.rating,
      reviewer_name: input.reviewer_name,
      product_id: input.product_id,
      customer_id: input.customer_id,
      status: input.status ?? ReviewStatus.APPROVED,
    })

    return new StepResponse(review, review.id)
  },
  async (reviewId: string | undefined, { container }) => {
    if (!reviewId) {
      return
    }
    const service: ProductReviewModuleService = container.resolve(
      PRODUCT_REVIEW_MODULE
    )
    await service.deleteReviews(reviewId)
  }
)
