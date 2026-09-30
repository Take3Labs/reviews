import ProductReviewModule from "../modules/product-review"
import CustomerModule from "@medusajs/medusa/customer"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  CustomerModule.linkable.customer,
  {
    linkable: ProductReviewModule.linkable.review,
    isList: true,
    deleteCascade: true,
  }
)
