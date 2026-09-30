import {
  MiddlewareRoute,
  authenticate,
} from "@medusajs/framework/http"

export const storeReviewsMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/reviews/pending",
    method: "GET",
    middlewares: [
      authenticate("customer", ["session", "bearer"]),
    ],
  },
]
