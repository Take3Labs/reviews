import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const customerId = req.auth_context.actor_id

  // 1. Fetch customer's non-canceled and delivered orders to get all purchased products
  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "status", "fulfillment_status", "items.product_id", "items.variant.product_id"],
    filters: { customer_id: customerId },
  })

  const purchasedProductIds = new Set<string>()
  for (const order of orders || []) {
    if (order.status === "canceled" || (order.fulfillment_status !== "delivered" && order.status !== "completed")) {
      continue
    }
    for (const item of order.items || []) {
      const pid = item.product_id || item.variant?.product_id
      if (pid) {
        purchasedProductIds.add(pid)
      }
    }
  }

  if (purchasedProductIds.size === 0) {
    return res.status(200).json({
      products: [],
      count: 0,
    })
  }

  // 2. Fetch existing reviews created by this customer
  const { data: reviews } = await query.graph({
    entity: "review",
    fields: ["product_id"],
    filters: { customer_id: customerId },
  })

  const reviewedProductIds = new Set(
    (reviews || []).map((review: any) => review.product_id)
  )

  // 3. Exclude already-reviewed products
  const pendingProductIds = Array.from(purchasedProductIds).filter(
    (productId) => !reviewedProductIds.has(productId)
  )

  if (pendingProductIds.length === 0) {
    return res.status(200).json({
      products: [],
      count: 0,
    })
  }

  // 4. Retrieve standard product details for the pending products
  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "subtitle",
      "description",
      "thumbnail",
      "collection_id",
      "status",
      "created_at",
      "updated_at",
    ],
    filters: { id: pendingProductIds },
  })

  return res.status(200).json({
    products: products || [],
    count: products?.length || 0,
  })
}
