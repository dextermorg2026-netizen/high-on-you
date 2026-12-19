# Execution & Data Flow

## 1. Authentication & Authorization Flow
1. **Customer Login:**
   - User signs in on the client using Firebase Auth (Google Sign-In or Phone OTP).
   - Firebase Auth client SDK generates a short-lived ID token (JWT).
   - Client sends the token in the `Authorization: Bearer <token>` header for authenticated requests.
2. **Server Auth Verification:**
   - `authMiddleware` calls `admin.auth().verifyIdToken(token)`.
   - Attaches `req.user = { uid, email, role, ... }` to Express request.
3. **Admin Verification:**
   - `adminMiddleware` checks if `req.user.admin === true` (from Firebase custom claims).
   - If not present or false, rejects with HTTP 403 Forbidden.

## 2. Ready-Made Artwork Purchase Flow
1. **Browse & Cart:**
   - Customer browses artwork (`GET /api/v1/products`).
   - Customer clicks "Add to Cart"; stored in Zustand (persisted in `localStorage`).
2. **Checkout Review:**
   - Client sends `{ items: [{ productId, qty }], addressId }` to `POST /api/v1/checkout/quote`.
   - Server loads live product documents from Firestore, checks stock, computes subtotal and shipping fee according to `settings/site` rules, and returns calculated breakdown in paise.
3. **Order Placement:**
   - Customer confirms checkout; client sends `POST /api/v1/orders`.
   - Server initiates a **Firestore Transaction**:
     - Fetches each product document.
     - Confirms sufficient stock exists.
     - Decrements available stock (reserving it) or flags it as reserved.
     - Creates order document in `orders` collection with status `pending_payment`.
   - Server initializes Razorpay order via Razorpay Node SDK with the server-verified total amount in paise.
   - Returns `{ orderId, razorpayOrderId, amount, currency: "INR", keyId }` to client.
4. **Payment Execution:**
   - Client opens Razorpay Checkout modal.
   - Customer pays via UPI, card, or netbanking.
5. **Payment Verification (Dual Path):**
   - **Path A (Frontend Return):** Client submits `POST /api/v1/payments/verify` with `{ razorpayOrderId, razorpayPaymentId, razorpaySignature }`. Server checks HMAC SHA256 signature.
   - **Path B (Webhook - Source of Truth):** Razorpay fires `payment.captured` event to `POST /api/v1/webhooks/razorpay`.
     - Server verifies `X-Razorpay-Signature`.
     - Checks if event ID was already processed in `webhookEvents` collection (idempotency guard).
     - Checks that the amount matches, then moves the order from `pending_payment` to `confirmed`. Stock was already taken when the order was created.
     - Triggers order confirmation email via Resend.
6. **Stock Release (Failures / Timeouts):**
   - A failed payment can be retried on the order page. After 30 minutes (checked every 5 minutes and before each new order), the server asks Razorpay whether the order was paid: if so it is confirmed, otherwise it is cancelled and its stock returned. If Razorpay cannot be reached, the stock stays reserved.
   - A payment that arrives after cancellation confirms the order if the artwork is still free. Otherwise the order is marked as needing a refund.

## 3. Custom Commission Flow
1. **Request Submission:**
   - Logged-in customer opens the commission stepper form (`/commissions/new`).
   - Customer requests signed upload params from `POST /api/v1/uploads/sign`.
   - Customer uploads up to 5 reference photos directly to Cloudinary.
   - Customer selects medium, dimensions/preset, framing preference, desired deadline, and text description.
   - Client submits `POST /api/v1/commissions`.
   - Saved as `customRequests` doc with status `submitted`.
   - Email notification dispatched to Vybhavi.
2. **Artist Review & Quote:**
   - Vybhavi opens the request in `/admin/commissions/:id`.
   - Reviews reference photos and requirement notes.
   - Submits quote: `{ price (paise), advancePercent (e.g. 50%), estimatedDays, note, validUntil }` via `POST /api/v1/admin/commissions/:id/quote`.
   - Request status transitions to `quoted`. Notification sent to customer.
3. **Customer Approval & Advance Payment:**
   - Customer inspects quote details on `/commissions/:id`.
   - Clicks "Accept Quote".
   - Client calls `POST /api/v1/commissions/:id/accept`.
   - Server creates a linked order record (`source: "commission"`) and generates a Razorpay order for the advance amount.
   - Customer completes payment; webhook updates commission status to `advance_paid`.
4. **Painting & Status Progression:**
   - Artist starts painting -> status `in_progress`.
   - Artist can upload work-in-progress (WIP) photos to `progressImages`.
   - When finished -> status `ready`.
5. **Balance Payment & Delivery:**
   - Customer receives notification that piece is ready.
   - Pays remaining balance via `POST /api/v1/commissions/:id/pay-balance`.
   - Status updates to `paid_full`.
   - Artist packs and ships; adds courier & tracking ID -> status `shipped`.
   - Carrier confirms delivery -> status `delivered`.

## 4. Message Thread Flow
- Embedded messaging inside `/commissions/:id` allows customer and artist to converse.
- Messages stored in `customRequests.messages` array with sender tag (`"customer"` | `"admin"`), message body, and timestamp.
- WhatsApp click-to-chat fallback button available using prefilled message text.
