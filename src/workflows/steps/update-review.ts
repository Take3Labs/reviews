import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PRODUCT_REVIEW_MODULE } from "../../modules/product-review"
import ProductReviewModuleService from "../../modules/product-review/service"
import { ReviewStatus } from "../../modules/product-review/models/review"

export type UpdateReviewStepInput = {
  id: string
  status?: ReviewStatus
  title?: string
  content?: string
}

export const updateReviewStep = createStep(
  "update-review",
  async (input: UpdateReviewStepInput, { container }) => {
    const service: ProductReviewModuleService = container.resolve(
      PRODUCT_REVIEW_MODULE
    )

    const prevReview = await service.retrieveReview(input.id)

    const updated = await service.updateReviews({
      id: input.id,
      ...(input.status ? { status: input.status } : {}),
      ...(input.title ? { title: input.title } : {}),
      ...(input.content ? { content: input.content } : {}),
    })

    const result = (Array.isArray(updated) ? updated[0] : updated) as typeof prevReview
    if (!result.product_id && prevReview.product_id) {
      result.product_id = prevReview.product_id
    }

    return new StepResponse(result, prevReview)
  },
  async (prevReview, { container }) => {
    if (!prevReview) {
      return
    }
    const service: ProductReviewModuleService = container.resolve(
      PRODUCT_REVIEW_MODULE
    )
    await service.updateReviews({
      id: prevReview.id,
      status: prevReview.status,
      title: prevReview.title,
      content: prevReview.content,
    })
  }
)
