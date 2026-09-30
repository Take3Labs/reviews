import {
  MiddlewareRoute,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { createFindParams } from "@medusajs/medusa/api/utils/validators"

export const AdminGetReviewsSchema = z
  .object({
    status: z.enum(["pending", "approved", "rejected"]).optional(),
    product_id: z.string().optional(),
    customer_id: z.string().optional(),
  })
  .extend(createFindParams().shape)

export type AdminGetReviewsSchema = z.infer<typeof AdminGetReviewsSchema>

export const AdminUpdateReviewSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]).optional(),
  title: z.string().optional(),
  content: z.string().optional(),
})

export type AdminUpdateReviewSchema = z.infer<typeof AdminUpdateReviewSchema>

export const adminReviewsMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/admin/reviews",
    method: "GET",
    middlewares: [
      validateAndTransformQuery(AdminGetReviewsSchema, {
        defaults: [
          "id",
          "title",
          "content",
          "rating",
          "reviewer_name",
          "status",
          "product_id",
          "customer_id",
          "created_at",
        ],
        isList: true,
        defaultLimit: 20,
      }),
    ],
  },
  {
    matcher: "/admin/reviews/:id",
    method: "POST",
    middlewares: [validateAndTransformBody(AdminUpdateReviewSchema)],
  },
]
