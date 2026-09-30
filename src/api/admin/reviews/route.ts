import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AdminGetReviewsSchema } from "./middlewares"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, AdminGetReviewsSchema>,
  res: MedusaResponse
) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { status, product_id, customer_id } = req.validatedQuery

  const filters: Record<string, any> = {}
  if (status) {
    filters.status = status
  }
  if (product_id) {
    filters.product_id = product_id
  }
  if (customer_id) {
    filters.customer_id = customer_id
  }

  const { data: reviews, metadata } = await query.graph({
    entity: "review",
    filters,
    ...req.queryConfig,
  })

  return res.status(200).json({
    reviews,
    count: metadata?.count ?? reviews.length,
    limit: req.queryConfig?.pagination?.take,
    offset: req.queryConfig?.pagination?.skip,
  })
}
