# PROJECT SPEC: Single-Seller Art & Craft E-commerce Site

> Hand this file to coding agents. Build in the phases listed in Section 14. Do not skip the security rules in Section 10.
> Replace `{{SITE_NAME}}` with the final brand name once chosen.

---

## 1. Overview

A production-grade, mobile-first e-commerce website for **Vybhavi**, an independent artist (Instagram: `artsyvybhs`, `viby.art`) who sells canvas paintings, sketches and custom artwork. She is the **only seller**.

Two sales flows:

1. **Ready-made artwork**: browse, add to cart, checkout, pay.
2. **Custom commission**: the customer uploads a reference photo and/or describes what they want, picks size and medium, and submits a request. Vybhavi reviews it and sets a price (quote). The customer approves the quote and pays (full or advance). She paints it and updates the status.

Also required: an **admin dashboard** for Vybhavi to manage artworks, orders, commissions and site settings.

**Primary device: mobile (about 85% of traffic). Desktop must also work well.**

---

## 2. Goals and Non-Goals

**Goals**
- Fast, simple, trustworthy checkout on mobile (UPI first)
- Vybhavi can manage everything herself without a developer
- Secure payments with server-side price calculation and verification
- Minimal, calm, art-first UI

**Non-Goals (v1)**
- Multi-vendor marketplace
- Reviews/ratings system, wishlists, coupons (can be added later)
- Native mobile apps (PWA only)
- International shipping (India only in v1; keep the data model extensible)

---

## 3. Tech Stack (fixed, do not substitute)

| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite + TypeScript |
| Styling | Tailwind CSS (mobile-first) |
| Routing | React Router |
| Server state | TanStack Query |
| Client state | Zustand (cart, persisted to localStorage) |
| PWA | vite-plugin-pwa |
| Forms/validation | React Hook Form + Zod |
| Backend | Node.js + Express + TypeScript |
| Validation | Zod on every request body/query |
| Security middleware | helmet, cors (allowlist), express-rate-limit |
| Database | Firestore (Spark plan) via Firebase Admin SDK |
| Auth | Firebase Auth (Google sign-in + phone OTP); admin via custom claim |
| Images | Cloudinary (signed uploads, auto WebP/AVIF, lazy loading) |
| Payments | Razorpay (UPI, cards, netbanking) + optional COD |
| Email | Resend (or Nodemailer) |
| Errors | Sentry (client + server) |
| CI/CD | GitHub Actions |
| Hosting | Frontend: Vercel or Cloudflare Pages. Backend: Railway or Render paid instance (**must not sleep**, since payment webhooks depend on it) |

> Note: verify current free-tier terms for Firebase, Cloudinary and the hosts before deploying; these change.

---

## 4. Monorepo Structure

```
/
├── client/                 # React storefront + admin (/admin routes)
│   ├── src/
│   │   ├── app/            # router, providers, layout
│   │   ├── features/
│   │   │   ├── catalog/    # product list, product page, filters
│   │   │   ├── cart/
│   │   │   ├── checkout/
│   │   │   ├── commissions/# custom request form, quote approval
│   │   │   ├── orders/     # my orders, tracking
│   │   │   ├── auth/
│   │   │   └── admin/      # dashboard modules
│   │   ├── components/     # shared UI primitives
│   │   ├── lib/            # api client, firebase, cloudinary helpers
│   │   └── styles/
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/       # orders, payments, commissions, uploads, email
│   │   ├── middleware/     # auth, admin, validate, error, rateLimit
│   │   ├── schemas/        # zod schemas
│   │   ├── lib/            # firebaseAdmin, razorpay, cloudinary
│   │   └── index.ts
│   └── tsconfig.json
├── shared/                 # shared TS types + zod schemas used by both
├── firestore.rules
├── .github/workflows/
└── README.md
```

---

## 5. Design System (simple and minimalistic)

**Principles:** art is the hero. Lots of whitespace. No clutter, no heavy shadows, no gradients except a subtle pastel accent. Large, high-quality images. One primary action per screen.

**Brand feel:** soft pastel pink and blue (from her watercolor-style branding), clean and warm.

**Palette (CSS variables / Tailwind theme)**
```
--bg:        #FFFFFF
--surface:   #FAF7F8      /* off-white cards/sections */
--text:      #1F1F24      /* near black */
--muted:     #6B6B76
--border:    #ECE7EA
--pink:      #F4C6D7      /* primary accent */
--pink-deep: #E58FB0      /* buttons, active states */
--blue:      #BFD7EA      /* secondary accent */
--blue-deep: #6C9BC4
--success:   #5BAA7C
--danger:    #D9534F
```

**Typography**
- Headings: a soft serif (e.g. Fraunces or DM Serif Display)
- Body/UI: Inter
- Base size 16px on mobile; never smaller than 14px for body text

**Components**
- Buttons: rounded-full or rounded-xl, solid `--pink-deep` primary, outlined secondary
- Cards: no heavy shadow; 1px border, generous padding
- Product grid: 2 columns on mobile, 3 on tablet, 4 on desktop
- Images: aspect-ratio boxes (4:5), blur-up placeholder, lazy loaded
- Mobile nav: simple top bar (logo, search, cart) plus a **bottom tab bar** (Home, Shop, Custom, Orders, Account)
- Touch targets at least 44px; sticky "Add to cart" bar on product page (mobile)
- Subtle motion only (150-250ms fades); respect `prefers-reduced-motion`
- Accessibility: WCAG AA contrast, alt text on all artwork, visible focus states

**Pages (storefront)**
1. Home: hero artwork, short intro, featured pieces, "Request a custom piece" CTA
2. Shop: grid, category chips, sort (newest, price), availability filter
3. Product page: image gallery (swipe), title, price, size/medium, availability, add to cart, description
4. Cart (drawer on mobile, page on desktop)
5. Checkout: address, shipping, payment (Razorpay)
6. Custom Order: step-by-step form (see Section 7)
7. My Orders / My Commissions: statuses and timelines
8. About, Contact, Shipping & Returns, Privacy, Terms
9. 404 and error pages

---

## 6. Data Model (Firestore)

All writes happen **only through the Express server** (Admin SDK). Client never reads or writes Firestore directly (see rules in Section 10).

### `products`
```
id, title, slug, description,
categoryId, tags[],
type: "ready" | "made_to_order",
price (integer, paise),
compareAtPrice? (paise),
stock (integer; one-off paintings default 1),
status: "draft" | "published" | "sold" | "hidden",
images: [{ url, publicId, width, height, alt }],
dimensions: { width, height, unit: "cm" | "in" },
medium (e.g. "Acrylic on canvas"),
framed: boolean,
weightGrams, 
createdAt, updatedAt
```

### `categories`
```
id, name, slug, sortOrder, coverImage?
```

### `users`
```
uid (Firebase UID), name, email, phone,
addresses: [{ id, name, phone, line1, line2, city, state, pincode, isDefault }],
role: "customer" | "admin",
createdAt
```

### `orders`
```
id, orderNumber (human-readable, e.g. VB-2025-0001),
userId, 
items: [{ productId, titleSnapshot, priceSnapshot, qty, imageSnapshot }],
subtotal, shippingFee, total (all paise, computed server-side),
shippingAddress,
payment: {
  method: "razorpay" | "cod",
  razorpayOrderId, razorpayPaymentId, status: "pending" | "paid" | "failed" | "refunded"
},
status: "pending_payment" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "refunded",
tracking: { courier, trackingId, url },
statusHistory: [{ status, at, note }],
source: "cart" | "commission",
commissionId?,
createdAt, updatedAt
```

### `customRequests` (commissions)
```
id, requestNumber, userId,
description,
referenceImages: [{ url, publicId }],   // up to 5
size (preset or custom "WxH cm"), medium, framed: boolean,
deadline? (customer's preferred date),
status: "submitted" | "quoted" | "accepted" | "rejected" | "expired"
        | "advance_paid" | "in_progress" | "ready" | "paid_full"
        | "shipped" | "delivered" | "cancelled",
quote: { price (paise), advancePercent, estimatedDays, note, quotedAt, validUntil },
messages: [{ from: "customer" | "admin", text, at }],
progressImages: [{ url, caption, at }],   // WIP photos Vybhavi can share
orderId?, 
statusHistory: [],
createdAt, updatedAt
```

### `settings` (single doc `site`)
```
shippingRules: { flatFee, freeAboveAmount },
codEnabled, codFee,
commissionAdvancePercentDefault,
announcementBar?, whatsappNumber, instagramLinks[],
sizePresets: [{ label, width, height, unit }],
mediumOptions[], 
storeOpen: boolean   // pause orders when she is away
```

Create the needed composite indexes and document them in README.

---

## 7. Core Flows

### 7.1 Ready-made purchase
1. Customer adds items to cart (Zustand, persisted).
2. At checkout, client sends **only** `{ items: [{productId, qty}], addressId, paymentMethod }`.
3. Server loads products, **recomputes all prices, shipping, total**, checks stock, then **reserves stock inside a Firestore transaction**.
4. Server creates a Razorpay order and returns its id.
5. Client opens Razorpay Checkout.
6. Server verifies the payment signature on return **and** processes the `payment.captured` webhook (webhook is the source of truth; handlers must be idempotent).
7. Order moves to `confirmed`, stock is finalized, and a confirmation email is sent.
8. Unpaid orders auto-release reserved stock after 15-30 minutes (scheduled job or lazy check).

### 7.2 Custom commission
1. Customer (logged in) fills a **mobile-friendly stepper form**:
   - Step 1: Upload reference photo(s) (max 5, max 10 MB each, jpg/png/webp/heic)
   - Step 2: Describe what they want
   - Step 3: Choose size (presets or custom), medium, framed or not, optional deadline
   - Step 4: Review and submit
2. Request is saved as `submitted`. Vybhavi gets an email (and a dashboard notification).
3. Vybhavi opens the request in the admin dashboard, views references, and **sets a price**, advance percentage, estimated days, and a note → status `quoted`. Customer is notified.
4. Customer views the quote and **accepts or rejects**. Quotes expire after `validUntil`.
5. On accept, the server creates an order (`source: "commission"`) and a Razorpay order for the advance (or full) amount. Webhook confirms, status becomes `advance_paid`.
6. Vybhavi updates progress (`in_progress`, optional WIP photos). When done, status becomes `ready` and the customer pays the balance → `paid_full`.
7. She ships it, adds tracking → `shipped` → `delivered`.
8. Simple message thread per request (customer and admin) so there is no need to leave the site. Add a WhatsApp click-to-chat link as a fallback.

---

## 8. API (REST, JSON, prefix `/api/v1`)

All inputs validated with Zod. Money is always integer paise. Standard error shape: `{ error: { code, message, details? } }`.

**Public**
- `GET /products` (query: category, status, sort, cursor, limit)
- `GET /products/:slug`
- `GET /categories`
- `GET /settings/public`

**Authenticated (customer)**
- `GET /me`, `PATCH /me`
- `POST/PATCH/DELETE /me/addresses`
- `POST /checkout/quote` (server-calculated totals preview)
- `POST /orders` (creates order + Razorpay order)
- `POST /payments/verify` (signature verification)
- `GET /orders`, `GET /orders/:id`
- `POST /uploads/sign` (Cloudinary signed upload params, restricted folder, size and format limits)
- `POST /commissions`, `GET /commissions`, `GET /commissions/:id`
- `POST /commissions/:id/accept`, `POST /commissions/:id/reject`
- `POST /commissions/:id/messages`
- `POST /commissions/:id/pay-balance`

**Webhooks**
- `POST /webhooks/razorpay` (raw body, signature verified, idempotent)

**Admin (requires `admin` claim)**
- Products: `POST/PATCH/DELETE /admin/products`, `POST /admin/products/:id/images`, reorder images
- Categories CRUD
- `GET /admin/orders`, `PATCH /admin/orders/:id/status`, add tracking, `POST /admin/orders/:id/refund`
- `GET /admin/commissions`, `POST /admin/commissions/:id/quote`, `PATCH /admin/commissions/:id/status`, add progress images, reply to messages
- `GET /admin/stats` (revenue, orders count, top products, pending commissions)
- `PATCH /admin/settings`

---

## 9. Admin Dashboard (`/admin`)

Simple, clean, mobile-friendly (Vybhavi will likely use her phone).

1. **Overview**: today's orders, pending commissions awaiting a quote, revenue this month, low-activity alerts
2. **Artworks**: list, search, add/edit form (multi-image upload with drag-to-reorder, price, size, medium, stock, status), quick toggle for published, hidden and sold
3. **Orders**: filter by status, order detail, update status, enter courier and tracking ID, print/download packing slip
4. **Commissions**: inbox of requests, detail view with reference images (zoomable), **"Set quote" form**, chat thread, status updates, upload WIP photos
5. **Categories**
6. **Settings**: shipping fees, COD toggle, advance percentage, size presets, announcement bar, WhatsApp number, **"Pause store"** toggle
7. Logout; route protected by admin custom claim (checked client-side for UX and **server-side for security**)

---

## 10. Security Requirements (mandatory)

- **Never trust the client for prices, totals, stock, or user roles.** Recompute everything on the server.
- **Firestore rules: deny all client reads/writes** (`allow read, write: if false;`). Only the server (Admin SDK) accesses data.
- Verify Firebase ID token on every authenticated route; admin routes also require `admin: true` custom claim (set via a one-time script, never via an API).
- Verify **Razorpay signatures** (checkout return and webhook); make webhook handling **idempotent** (store processed event IDs).
- Cloudinary: **signed uploads only**, restricted folder, allowed formats, max file size; never expose the API secret to the client.
- Helmet, strict CORS allowlist, rate limiting (stricter on auth, uploads, checkout), request size limits.
- Sanitize and validate all text input; escape on render; no `dangerouslySetInnerHTML` with user content.
- Secrets only in environment variables; `.env` files are git-ignored; provide `.env.example`.
- Use Firestore **transactions** for stock changes to prevent overselling.
- Don't log PII or payment details. Sentry must scrub sensitive fields.
- HTTPS only; set secure headers; enable dependency audit in CI.
- Privacy Policy, Terms, and Shipping/Returns pages (required for Razorpay onboarding).

---

## 11. Non-Functional Requirements

- **Performance:** Lighthouse mobile score of 90+ for performance and accessibility on home, shop and product pages. LCP under 2.5s on 4G. Route-level code splitting. Images via Cloudinary transforms (`f_auto,q_auto,w_*`), `srcset`, lazy loading.
- **SEO:** per-page titles/meta, Open Graph tags (so art shares well on WhatsApp/Instagram), JSON-LD `Product` schema, sitemap.xml, robots.txt, clean slugs.
- **PWA:** installable, offline fallback page, cached static assets, app icons from the logo.
- **Reliability:** graceful error and loading states everywhere; empty states with friendly copy; Razorpay failure and retry handling.
- **Browser support:** last 2 versions of Chrome, Safari (iOS 15+), Firefox, Edge.
- **Accessibility:** keyboard navigable, semantic HTML, ARIA where needed.
- **Code quality:** strict TypeScript, ESLint + Prettier, absolute imports, shared Zod schemas, meaningful commit messages.

---

## 12. Environment Variables (`.env.example`)

```
# server
PORT=8080
NODE_ENV=production
CLIENT_ORIGIN=https://example.com
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
RESEND_API_KEY=
EMAIL_FROM=
SENTRY_DSN=

# client
VITE_API_URL=
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
VITE_RAZORPAY_KEY_ID=
VITE_CLOUDINARY_CLOUD_NAME=
VITE_SENTRY_DSN=
```

---

## 13. Testing and Quality

- Server: unit tests for price calculation, stock reservation, signature verification, and commission state transitions (Vitest/Jest + Supertest)
- Client: component tests for cart and forms (Vitest + Testing Library); one Playwright E2E for "browse → add to cart → checkout (Razorpay test mode)" and one for "submit commission → admin quote → accept"
- Use Razorpay **test mode** until launch; include a go-live checklist in the README

---

## 14. Build Phases (follow in order)

1. **Foundation:** monorepo setup, TypeScript, lint/format, Firebase Admin, Express skeleton, auth middleware, Tailwind theme and design tokens, CI
2. **Catalog:** categories and products API, admin artwork CRUD with Cloudinary uploads, storefront Home, Shop and Product pages
3. **Cart and Checkout:** Zustand cart, address management, server-side quote, order creation, Razorpay integration, webhook, order confirmation email, My Orders
4. **Commissions:** request form, uploads, admin quote flow, accept/reject, advance and balance payments, messaging, progress photos
5. **Admin polish:** overview stats, order management, settings, pause-store toggle
6. **Hardening:** security review against Section 10, rate limits, error handling, Sentry, tests
7. **Performance, SEO and PWA:** Lighthouse pass, meta/OG tags, sitemap, offline page
8. **Launch:** deploy (frontend on Vercel/Cloudflare, backend on always-on host), custom domain, Razorpay live keys, final QA on real phones

---

## 15. Acceptance Criteria (definition of done)

- A customer can browse, add to cart, pay via UPI/card in Razorpay test mode, and see the order in "My Orders" with a confirmation email
- A paid order is confirmed **even if the customer closes the tab** (webhook path tested)
- Two customers cannot buy the same one-off painting
- A customer can submit a commission with reference photos; Vybhavi can quote it from her phone; the customer can accept and pay the advance
- Vybhavi can add, edit, hide and mark artworks sold without touching code
- No price or total can be altered from the browser
- Lighthouse mobile 90+ on key pages; the site installs as a PWA
- All Section 10 requirements verified

---

## 16. Open Items / Defaults

- Brand name: `{{SITE_NAME}}`, TBD
- Default shipping: flat fee with a free-shipping threshold (configurable in settings)
- Default commission advance: 50% (configurable)
- Quote validity: 7 days (configurable)
- COD: off by default (toggle in settings)
- Currency: INR; all amounts stored in paise
