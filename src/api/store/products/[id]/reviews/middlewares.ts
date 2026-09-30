import {
  MiddlewareRoute,
  validateAndTransformBody,
  validateAndTransformQuery,
  authenticate,
} from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { createFindParams } from "@medusajs/medusa/api/utils/validators"

export const CreateReviewSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
  rating: z.number().int().min(1).max(5),
  reviewer_name: z.string().optional(),
})

export type CreateReviewSchema = z.infer<typeof CreateReviewSchema>

export const GetProductReviewsSchema = createFindParams()
export type GetProductReviewsSchema = z.infer<typeof GetProductReviewsSchema>

export const productReviewsMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/products/:id/reviews",
    method: "POST",
    middlewares: [
      authenticate("customer", ["session", "bearer"]),
      validateAndTransformBody(CreateReviewSchema),
    ],
  },
  {
    matcher: "/store/products/:id/reviews",
    method: "GET",
    middlewares: [
      validateAndTransformQuery(GetProductReviewsSchema, {
        defaults: [
          "id",
          "title",
          "content",
          "rating",
          "reviewer_name",
          "status",
          "created_at",
        ],
        isList: true,
        defaultLimit: 20,
      }),
    ],
  },
]
