import ProductReviewModule from "../modules/product-review"
import ProductModule from "@medusajs/medusa/product"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  ProductModule.linkable.product,
  {
    linkable: ProductReviewModule.linkable.review,
    isList: true,
    deleteCascade: true,
  }
)
