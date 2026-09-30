# Product Reviews Plugin for Medusa v2 (`@take3labs/reviews`)

A product reviews plugin for Medusa v2 with verified purchaser validation, customizable status moderation, rating constraints, and seamless storefront integration.

---

## Features

- **Verified Buyer Enforcement**: Automatically checks order history to ensure only customers who purchased the product can submit a review.
- **Rating Constraint**: Enforces ratings between 1 and 5 both via database check constraints and API schema validation.
- **Automatic Reviewer Name**: Defaults / prefills the reviewer's name from the authenticated customer's first name if not provided.
- **Status Lifecycle**: Supports `approved` (default), `pending`, and `rejected` statuses.
- **Automatic Product Rating Sync**: Automatically aggregates approved reviews into `metadata.rating` and `metadata.reviews_count` on the core `Product` via background event subscribers.
- **Module Links**: Automatically linked to Medusa's core `Product` and `Customer` modules via remote links.
- **Storefront & Admin API**: Exposes endpoints for customer review submission, public review retrieval, and administrative moderation.

---

## Data Model

The `Review` entity contains the following properties:

| Property | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique identifier (e.g., `rev_...`). |
| `title` | `string` | Review headline/title. |
| `content` | `string` | Detailed review feedback. |
| `rating` | `integer` | Rating value from `1` to `5` (enforced with DB check constraint). |
| `reviewer_name` | `string` | Display name of reviewer (prefilled with customer's first name). |
| `status` | `enum` | `'pending'` \| `'approved'` \| `'rejected'` (default: `'approved'`). |
| `product_id` | `string` | ID of the reviewed product. |
| `customer_id` | `string` | ID of the reviewing customer. |
| `created_at` | `timestamptz`| Timestamp when the review was created. |
| `updated_at` | `timestamptz`| Timestamp when the review was last updated. |

---

## Installation & Configuration

### 1. Install the Plugin

In your Medusa backend application, install the package:

```bash
npm install @take3labs/reviews
```

*(For local development/testing, link via `yalc` or relative path).*

### 2. Configure `medusa-config.ts`

Add the plugin to your `medusa-config.ts`:

```typescript
import { defineConfig } from "@medusajs/framework/utils"

module.exports = defineConfig({
  projectConfig: {
    // ...
  },
  plugins: [
    {
      resolve: "@take3labs/reviews",
      options: {},
    },
  ],
})
```

### 3. Run Database Migrations

Apply the review table migration and sync module links to your Medusa database:

```bash
npx medusa db:migrate
```

---

## API Endpoints

### Storefront Endpoints

#### 1. Submit Product Review
- **Method**: `POST`
- **Path**: `/store/products/:id/reviews`
- **Authentication**: Required (`Customer` session or bearer token)
- **Request Body**:
```json
{
  "title": "Excellent running shoes!",
  "content": "Super comfortable and light. Used them for my marathon training.",
  "rating": 5,
  "reviewer_name": "Jane" // Optional: defaults to customer's first name
}
```
- **Responses**:
  - `201 Created`: Returns `{ "review": { ... } }`
  - `401 Unauthorized`: Not logged in as a customer.
  - `403 Forbidden / Not Allowed`: Returned if customer has not purchased this product (`"Only customers who have purchased this product can review it."`).
  - `400 Bad Request`: Validation failure (e.g. rating not between 1 and 5).

#### 2. Get Product Reviews
- **Method**: `GET`
- **Path**: `/store/products/:id/reviews`
- **Authentication**: None (Public)
- **Query Parameters**:
  - `limit`: Number of items to retrieve (default: `20`).
  - `offset`: Number of items to skip for pagination (default: `0`).
  - `order`: Sort field, e.g. `-created_at` for newest first.
- **Response**:
```json
{
  "reviews": [
    {
      "id": "rev_01J...",
      "title": "Excellent running shoes!",
      "content": "Super comfortable and light...",
      "rating": 5,
      "reviewer_name": "Jane",
      "status": "approved",
      "created_at": "2026-09-30T10:00:00.000Z"
    }
  ],
  "count": 1,
  "limit": 20,
  "offset": 0
```

#### 3. Get Pending Reviews
- **Method**: `GET`
- **Path**: `/store/reviews/pending`
- **Authentication**: Customer session / Bearer token
- **Description**: Returns all products purchased by the customer (excluding canceled orders) that have not yet been reviewed by them. Ideal for customer account "Pending Reviews" tabs.
- **Response**:
```json
{
  "products": [
    {
      "id": "prod_01J...",
      "title": "Running Shoes",
      "handle": "running-shoes",
      "subtitle": "Comfortable trainers",
      "description": "...",
      "thumbnail": "https://...",
      "collection_id": "pcol_...",
      "status": "published",
      "created_at": "2026-09-30T10:00:00.000Z",
      "updated_at": "2026-09-30T10:00:00.000Z"
    }
  ],
  "count": 1
}
```

---

### Admin Endpoints

#### 1. List All Reviews
- **Method**: `GET`
- **Path**: `/admin/reviews`
- **Authentication**: Admin token / session
- **Query Parameters**:
  - `status`: Filter by status (`pending`, `approved`, `rejected`).
  - `product_id`: Filter by product ID.
  - `customer_id`: Filter by customer ID.
  - `limit`, `offset`, `order`.

#### 2. Moderate / Update Review
- **Method**: `POST`
- **Path**: `/admin/reviews/:id`
- **Authentication**: Admin token / session
- **Request Body**:
```json
{
  "status": "rejected" // or "approved" / "pending"
}
```

---

## Automatic Product Rating Synchronization

The plugin automatically recalculates and synchronizes rating metrics to the core Medusa `Product` whenever reviews are added or modified:

1. **Lifecycle Events**:
   - `review.created` is emitted whenever a review is submitted via `createReviewWorkflow`.
   - `review.updated` is emitted whenever a review is modified or moderated via `updateReviewWorkflow`.
   - Both events transmit the target `product_id`.

2. **Background Subscriber (`src/subscribers/sync-product-ratings.ts`)**:
   - Listens to `review.created` and `review.updated`.
   - Uses Medusa's `query.graph()` to retrieve all reviews for the product having `status: "approved"`.
   - Computes:
     - `metadata.rating`: Arithmetic average of approved ratings rounded to 1 decimal place (e.g. `4.8`). `0` if no approved reviews exist.
     - `metadata.reviews_count`: Total count of approved reviews.
   - Updates the core product using `@medusajs/medusa/core-flows`'s `updateProductsWorkflow`, preserving any existing product metadata.

This eliminates the need for expensive joins on product listing pages: you can display product ratings directly from `product.metadata.rating` and `product.metadata.reviews_count`.

---

## Storefront Frontend Integration (Next.js / React)

While frontend applications can use `@medusajs/js-sdk` to interact with custom store routes, there are a few important nuances for custom non-native routes like the reviews API.

### Why Next.js Server Actions Are Required for Custom Plugin Routes
When integrating custom Medusa backend routes with a Next.js storefront, you often encounter `401 Unauthorized` errors when making client-side requests using the Medusa JS SDK. Here is why:

1. **Missing Publishable API Key**: The Medusa JS SDK automatically injects the `x-publishable-api-key` header for standard out-of-the-box routes. However, for custom plugin routes (e.g., `/store/reviews/pending`), the SDK does not inherently know it needs to attach this key. It must be manually passed in the `headers` object.
2. **The `httpOnly` JWT Cookie Security**: Medusa handles authentication by setting an `httpOnly` cookie named `_medusa_jwt`. Because it is `httpOnly`, the browser hides it from client-side JavaScript for security reasons (you cannot read it using `document.cookie`).
3. **Cross-Origin Cookie Limitations**: If your Next.js storefront (`localhost:8000`) and Medusa backend (`localhost:9000`) are running on different origins, standard client-side fetch requests might not automatically include the `httpOnly` cookie due to strict CORS and SameSite cookie policies, especially for non-standard routes.
4. **The Server Action Solution**: By moving the API calls to Next.js Server Actions (`"use server"`), the fetch request is executed from the Node.js server rather than the user's browser. Node.js can easily read incoming request cookies using `cookies()` from `next/headers`. We can extract the `_medusa_jwt` token securely and explicitly pass it as an `Authorization: Bearer <token>` header alongside the `x-publishable-api-key`. 

This approach completely bypasses browser cookie limitations, correctly authenticating the user and eliminating the `401` error.

### 1. Initializing the Medusa JS SDK (Server Actions Example)

```typescript
import Medusa from "@medusajs/js-sdk"
import { cookies } from "next/headers"

export const sdk = new Medusa({
  baseUrl: process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000",
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
  auth: {
    type: "jwt",
  },
})

// Helper to construct headers for custom store routes
export const getCustomStoreHeaders = () => {
  const token = cookies().get("_medusa_jwt")?.value
  
  return {
    "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY!,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}
```

### 2. Fetch Product Reviews (Server Action)

```typescript
// components/reviews/ProductReviewsList.tsx
"use client"

import { useEffect, useState } from "react"
import { sdk } from "@/lib/medusa"

interface Review {
  id: string
  title: string
  content: string
  rating: number
  reviewer_name: string
  created_at: string
}

export function ProductReviewsList({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchReviews() {
      try {
        const response = await sdk.client.fetch<{
          reviews: Review[]
          count: number
        }>(`/store/products/${productId}/reviews`, {
          method: "GET",
          query: {
            order: "-created_at",
            limit: 10,
          },
        })
        setReviews(response.reviews)
      } catch (err) {
        console.error("Error loading reviews:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchReviews()
  }, [productId])

  if (loading) return <div>Loading reviews...</div>
  if (!reviews.length) return <div>No reviews yet. Be the first to leave one!</div>

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <div key={review.id} className="border p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-lg">{review.title}</h4>
            <span className="text-yellow-500">{"★".repeat(review.rating)}</span>
          </div>
          <p className="text-sm text-gray-500">
            By {review.reviewer_name} on {new Date(review.created_at).toLocaleDateString()}
          </p>
          <p className="mt-2 text-gray-700">{review.content}</p>
        </div>
      ))}
    </div>
  )
}
```

### 3. Review Submission Form (Verified Buyers Only)

```typescript
// components/reviews/CreateReviewForm.tsx
"use client"

import { useState } from "react"
import { sdk } from "@/lib/medusa"

export function CreateReviewForm({
  productId,
  onSuccess,
}: {
  productId: string
  onSuccess?: () => void
}) {
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [rating, setRating] = useState(5)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await sdk.client.fetch(`/store/products/${productId}/reviews`, {
        method: "POST",
        body: {
          title,
          content,
          rating: Number(rating),
        },
      })
      setTitle("")
      setContent("")
      setRating(5)
      if (onSuccess) onSuccess()
    } catch (err: any) {
      if (err?.message?.includes("purchased")) {
        setError("Only customers who have purchased this product can leave a review.")
      } else if (err?.status === 401) {
        setError("Please log in to submit a review.")
      } else {
        setError(err?.message || "Failed to submit review.")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="border p-4 rounded-lg space-y-4">
      <h3 className="font-semibold text-xl">Write a Review</h3>

      {error && <div className="text-red-600 text-sm">{error}</div>}

      <div>
        <label className="block text-sm font-medium">Rating</label>
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="border p-2 rounded w-full"
        >
          <option value={5}>5 Stars - Excellent</option>
          <option value={4}>4 Stars - Good</option>
          <option value={3}>3 Stars - Average</option>
          <option value={2}>2 Stars - Poor</option>
          <option value={1}>1 Star - Terrible</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium">Review Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Summarize your review"
          className="border p-2 rounded w-full"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Review Content</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
          rows={4}
          placeholder="Share your experience with this item..."
          className="border p-2 rounded w-full"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="bg-black text-white px-4 py-2 rounded hover:bg-gray-800 disabled:opacity-50"
      >
        {isSubmitting ? "Submitting..." : "Submit Review"}
      </button>
    </form>
  )
}
```

---

## Development & Testing

```bash
# Build plugin
npm run build

# Run linter
npm run lint

# Start in watch/develop mode
npm run dev
```

---

## License

MIT © Take3Labs
