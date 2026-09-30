import { model } from "@medusajs/framework/utils"

export const ReviewStatus = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const

export type ReviewStatus = (typeof ReviewStatus)[keyof typeof ReviewStatus]

const Review = model
  .define("review", {
    id: model.id().primaryKey(),
    title: model.text(),
    content: model.text(),
    rating: model.number(),
    reviewer_name: model.text(),
    status: model
      .enum([ReviewStatus.PENDING, ReviewStatus.APPROVED, ReviewStatus.REJECTED])
      .default(ReviewStatus.APPROVED),
    product_id: model.text(),
    customer_id: model.text(),
  })
  .checks([
    {
      name: "rating_range_check",
      expression: (columns) => `${columns.rating} >= 1 AND ${columns.rating} <= 5`,
    },
  ])

export default Review
