import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"

type ReviewEventData = {
  id?: string
  product_id?: string
}

export default async function syncProductRatingsHandler({
  event: { name, data },
  container,
}: SubscriberArgs<ReviewEventData>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const productId = data?.product_id

  if (!productId) {
    logger.warn(
      `[sync-product-ratings] Received event "${name}" without product_id in payload`
    )
    return
  }

  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)

    // Fetch all approved reviews for this product
    const { data: reviews } = await query.graph({
      entity: "review",
      fields: ["id", "rating", "status", "product_id"],
      filters: {
        product_id: productId,
        status: "approved",
      },
    })

    const reviewsCount = reviews?.length || 0
    let avgRating = 0

    if (reviewsCount > 0) {
      const sum = reviews.reduce(
        (acc: number, r: any) => acc + (Number(r.rating) || 0),
        0
      )
      // Round to 1 decimal place (e.g. 4.5)
      avgRating = Math.round((sum / reviewsCount) * 10) / 10
    }

    // Retrieve existing product metadata so other fields are preserved
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "metadata"],
      filters: {
        id: productId,
      },
    })

    if (!products || products.length === 0) {
      logger.warn(
        `[sync-product-ratings] Product ${productId} not found when syncing ratings`
      )
      return
    }

    const product = products[0]
    const existingMetadata =
      (product.metadata as Record<string, unknown>) || {}

    await updateProductsWorkflow(container).run({
      input: {
        products: [
          {
            id: productId,
            metadata: {
              ...existingMetadata,
              rating: avgRating,
              reviews_count: reviewsCount,
            },
          },
        ],
      },
    })

    logger.info(
      `[sync-product-ratings] Synced ratings for product ${productId}: rating=${avgRating}, reviews_count=${reviewsCount}`
    )
  } catch (error: any) {
    logger.error(
      `[sync-product-ratings] Error syncing ratings for product ${productId}: ${error?.message || error}`
    )
  }
}

export const config: SubscriberConfig = {
  event: ["review.created", "review.updated"],
}
