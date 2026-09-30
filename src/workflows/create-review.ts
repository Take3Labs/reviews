import { createRemoteLinkStep, emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { Modules } from "@medusajs/framework/utils"
import { LinkDefinition } from "@medusajs/framework/types"
import { PRODUCT_REVIEW_MODULE } from "../modules/product-review"
import { verifyCustomerPurchaseStep } from "./steps/verify-customer-purchase"
import { createReviewStep } from "./steps/create-review"
import { ReviewStatus } from "../modules/product-review/models/review"

export type CreateReviewWorkflowInput = {
  product_id: string
  customer_id: string
  title: string
  content: string
  rating: number
  reviewer_name?: string
  status?: ReviewStatus
}

export const createReviewWorkflow = createWorkflow(
  "create-review",
  function (input: CreateReviewWorkflowInput) {
    const verified = verifyCustomerPurchaseStep({
      customer_id: input.customer_id,
      product_id: input.product_id,
      reviewer_name: input.reviewer_name,
    })

    const reviewInput = transform(
      { input, verified },
      ({ input, verified }) => ({
        title: input.title,
        content: input.content,
        rating: input.rating,
        reviewer_name: verified.reviewer_name,
        product_id: input.product_id,
        customer_id: input.customer_id,
        status: input.status,
      })
    )

    const review = createReviewStep(reviewInput)

    const linkData = transform(
      { input, review },
      ({ input, review }): LinkDefinition[] => [
        {
          [Modules.PRODUCT]: {
            product_id: input.product_id,
          },
          [PRODUCT_REVIEW_MODULE]: {
            review_id: review.id,
          },
        },
        {
          [Modules.CUSTOMER]: {
            customer_id: input.customer_id,
          },
          [PRODUCT_REVIEW_MODULE]: {
            review_id: review.id,
          },
        },
      ]
    )

    createRemoteLinkStep(linkData)

    const eventData = transform(
      { review, input },
      ({ review, input }) => ({
        id: review.id,
        product_id: input.product_id,
      })
    )

    emitEventStep({
      eventName: "review.created",
      data: eventData,
    })

    return new WorkflowResponse(review)
  }
)

export default createReviewWorkflow
