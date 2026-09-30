import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { updateReviewWorkflow } from "../../../../workflows/update-review"
import { AdminUpdateReviewSchema } from "../middlewares"
import { ReviewStatus } from "../../../../modules/product-review/models/review"

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdateReviewSchema>,
  res: MedusaResponse
) {
  const { id } = req.params
  const { status, title, content } = req.validatedBody

  const { result } = await updateReviewWorkflow(req.scope).run({
    input: {
      id,
      status: status as ReviewStatus | undefined,
      title,
      content,
    },
  })

  return res.status(200).json({ review: result })
}
