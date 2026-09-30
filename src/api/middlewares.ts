import { defineMiddlewares } from "@medusajs/framework/http"
import { productReviewsMiddlewares } from "./store/products/[id]/reviews/middlewares"
import { adminReviewsMiddlewares } from "./admin/reviews/middlewares"

export default defineMiddlewares({
  routes: [...productReviewsMiddlewares, ...adminReviewsMiddlewares],
})
