import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { emitEventStep } from "@medusajs/medusa/core-flows"
import { updateReviewStep, UpdateReviewStepInput } from "./steps/update-review"

export const updateReviewWorkflow = createWorkflow(
  "update-review",
  function (input: UpdateReviewStepInput) {
    const review = updateReviewStep(input)

    const eventData = transform({ review }, ({ review }) => {
      const reviewObj = Array.isArray(review) ? review[0] : review
      return {
        id: reviewObj?.id,
        product_id: reviewObj?.product_id,
      }
    })

    emitEventStep({
      eventName: "review.updated",
      data: eventData,
    })

    return new WorkflowResponse(review)
  }
)

export default updateReviewWorkflow
