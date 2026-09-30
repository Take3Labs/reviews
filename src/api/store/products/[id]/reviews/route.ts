import {
  AuthenticatedMedusaRequest,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createReviewWorkflow } from "../../../../../workflows/create-review"
import { CreateReviewSchema } from "./middlewares"
import { ReviewStatus } from "../../../../../modules/product-review/models/review"

export async function POST(
  req: AuthenticatedMedusaRequest<CreateReviewSchema>,
  res: MedusaResponse
) {
  const customerId = req.auth_context.actor_id
  const productId = req.params.id
  const { title, content, rating, reviewer_name } = req.validatedBody

  const { result } = await createReviewWorkflow(req.scope).run({
    input: {
      product_id: productId,
      customer_id: customerId,
      title,
      content,
      rating,
      reviewer_name,
    },
  })

  return res.status(201).json({ review: result })
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const productId = req.params.id

  const { data: reviews, metadata } = await query.graph({
    entity: "review",
    filters: {
      product_id: productId,
      status: ReviewStatus.APPROVED,
    },
    ...req.queryConfig,
  })

  return res.status(200).json({
    reviews,
    count: metadata?.count ?? reviews.length,
    limit: req.queryConfig?.pagination?.take,
    offset: req.queryConfig?.pagination?.skip,
  })
}
