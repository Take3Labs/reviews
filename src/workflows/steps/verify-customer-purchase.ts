import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

export type VerifyCustomerPurchaseStepInput = {
  customer_id: string
  product_id: string
  reviewer_name?: string
}

export type VerifyCustomerPurchaseStepOutput = {
  reviewer_name: string
}

export const verifyCustomerPurchaseStep = createStep(
  "verify-customer-purchase",
  async (
    input: VerifyCustomerPurchaseStepInput,
    { container }
  ): Promise<StepResponse<VerifyCustomerPurchaseStepOutput>> => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)

    // 1. Fetch customer to verify existence and get default first name
    const { data: customers } = await query.graph({
      entity: "customer",
      fields: ["id", "first_name", "last_name"],
      filters: { id: input.customer_id },
    })

    if (!customers || customers.length === 0) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Customer with id "${input.customer_id}" not found.`
      )
    }

    const customer = customers[0]

    // 2. Fetch customer's orders to verify product purchase
    const { data: orders } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id", "status", "fulfillment_status", "items.product_id", "items.variant.product_id"],
      filters: {
        customer_id: input.customer_id,
      },
    })

    const hasPurchasedAndDelivered = orders.some((order: any) => {
      // Exclude canceled orders if any
      if (order.status === "canceled") {
        return false
      }
      if (order.fulfillment_status !== "delivered" && order.status !== "completed") {
        return false
      }
      return order.items?.some(
        (item: any) => {
          const pid = item.product_id || item.variant?.product_id
          return pid === input.product_id
        }
      )
    })

    if (!hasPurchasedAndDelivered) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Only customers who have purchased and received this product can review it."
      )
    }

    const reviewerName =
      input.reviewer_name?.trim() ||
      customer.first_name?.trim() ||
      "Verified Buyer"

    return new StepResponse({
      reviewer_name: reviewerName,
    })
  }
)
