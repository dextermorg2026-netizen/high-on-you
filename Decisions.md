# Architectural & Technical Decisions Log

## DEC-001: Monorepo Architecture with Shared Package
- **Date:** 2026-10-24
- **Status:** Accepted
- **Context:** The application needs a React client (storefront + admin) and an Express backend, both sharing TypeScript interfaces and Zod validation rules.
- **Decision:** Use an npm/pnpm workspaces monorepo containing `client/`, `server/`, and `shared/` directories.
- **Consequences:** Single source of truth for DTOs, entity models, and validation schemas. Both client and server stay in sync without redundant typing.

## DEC-002: Strict Server Authority & Locked-Down Firestore Rules
- **Date:** 2026-10-24
- **Status:** Accepted
- **Context:** Allowing client-side reads/writes to Firestore exposes price manipulation, stock tampering, and role escalation risks.
- **Decision:** Lock Firestore completely to client access (`allow read, write: if false;`). All database access must be brokered through Express using the Firebase Admin SDK.
- **Consequences:** All transactions, calculations, and access control happen server-side under full audit and security guarantees.

## DEC-003: Monetary Calculations in Integer Paise
- **Date:** 2026-10-24
- **Status:** Accepted
- **Context:** Floating point arithmetic in JavaScript causes precision errors (e.g. `0.1 + 0.2 !== 0.3`). Razorpay accepts amounts in paise (smallest currency unit for INR).
- **Decision:** Store and compute all financial figures (subtotals, discounts, shipping, total, advance) as whole integers representing paise (1 INR = 100 paise). Conversion to INR string only occurs at the UI display layer.
- **Consequences:** Zero rounding discrepancies between order calculation and Razorpay payment capture.

## DEC-004: Stock Reservation inside Firestore Transactions
- **Date:** 2026-10-24
- **Status:** Accepted
- **Context:** Original paintings are unique 1-of-1 items. Simultaneous checkout attempts by two buyers could result in double-selling.
- **Decision:** Perform inventory reservation inside a Firestore transaction during the order creation endpoint (`POST /orders`). If stock is 0, the transaction aborts with a 409 Conflict. A 30-minute expiration releases uncompleted reservations.
- **Consequences:** Guarantees atomicity and eliminates race conditions.

## DEC-005: Idempotent Razorpay Webhook as Payment Source of Truth
- **Date:** 2026-10-24
- **Status:** Accepted
- **Context:** Mobile users frequently close browser tabs immediately upon completing UPI payments, before redirect callbacks fire.
- **Decision:** Treat Razorpay `payment.captured` webhooks as the definitive source of truth. Log processed event IDs in Firestore to ensure idempotent execution. Frontend verification (`/payments/verify`) acts as an immediate UX fallback.
- **Consequences:** Orders are reliably fulfilled even if the customer's browser disconnects or closes immediately after payment.

## DEC-006: Direct-to-Cloudinary Uploads with Ephemeral Server Signatures
- **Date:** 2026-10-24
- **Status:** Accepted
- **Context:** Mobile reference photo uploads (up to 5 images, up to 10MB each) should not overload the Express backend server with large multipart payloads.
- **Decision:** The server exposes `POST /api/v1/uploads/sign` which generates a time-limited HMAC signature with restricted folder, size, and MIME type rules. The client uploads directly to Cloudinary using this signature.
- **Consequences:** Keeps backend memory and bandwidth usage minimal while maintaining strict upload parameters and keeping API secrets hidden.

## DEC-007: Sold Artworks Stay Public, and Zero Stock Means Sold
- **Date:** 2026-12-19
- **Status:** Accepted
- **Context:** The shop needs an availability filter, and filtering on both status and stock would complicate Firestore queries.
- **Decision:** The product service changes a `published` artwork with no stock to `sold`. The shop shows `published` artworks by default and `sold` ones under a separate filter. Drafts and hidden artworks stay private.
- **Consequences:** The shop filters on one field. Restocking a sold artwork also means setting its status back to Published. To remove a sold artwork from the site, set it to Hidden.

## DEC-008: Ask Razorpay Directly as a Backup to the Webhook
- **Date:** 2026-12-19
- **Status:** Accepted
- **Context:** A webhook can be late, missed, or not set up (as in local development). Releasing stock for an order that was paid would oversell it.
- **Decision:** One repeat-safe function, `confirmPayment`, records every payment. The webhook calls it, and the server also asks Razorpay when a customer returns from paying, opens a pending order, or an order expires.
- **Consequences:** A missed webhook no longer loses a paid order. Viewing a pending order makes one extra Razorpay request.

## DEC-009: Commission Payments Are Ordinary Orders
- **Date:** 2026-12-19
- **Status:** Accepted
- **Context:** A commission has up to two payments (advance and balance). Both need the same Razorpay, webhook, expiry and refund handling as shop orders.
- **Decision:** Each payment creates an order with `source: "commission"`. Confirming it moves the commission forward in the same transaction, and only if that payment is still due. Quoted prices include delivery, and advances round up to a whole rupee.
- **Consequences:** There is one payment path to maintain. Duplicate or late commission payments are flagged for refund. Commission orders are left out of the admin packing list.

## DEC-010: Vibrant Redesign
- **Date:** 2026-12-19
- **Status:** Accepted (requested by the owner)
- **Context:** The owner wants a modern, vibrant site. `PROJECT_SPEC.md` section 5 asks for a minimal pastel design.
- **Decision:** Use hot pink, cobalt, marigold and green, with bold headings, paint drips under coloured headings and coloured mats around artworks. This replaces section 5's palette, fonts and "subtle" styling. Mobile-first layout, 44px touch targets and reduced-motion support stay.
- **Consequences:** The spec's design section is out of date until the owner approves editing it.

## DEC-011: Ask for Sign-In as Late as Possible
- **Date:** 2026-12-19
- **Status:** Accepted (requested by the owner)
- **Context:** Visitors met a sign-in wall before seeing the custom artwork form, and signing in took them away from their page.
- **Decision:** Anyone can fill in the custom artwork form. Sign-in is asked for only to upload photos or send the request, in a dialog on the same page. Other private pages sign in in place. Launch with Google sign-in; phone codes come later because they usually need Firebase's paid plan.
- **Consequences:** The photo step moved after the idea and details. There is no guest checkout, because quotes, balances and messages need a private account.

## DEC-012: Host the Website and Server on Render
- **Date:** 2026-12-19
- **Status:** Accepted (the owner chose Render; plan still to be chosen)
- **Context:** The spec suggests Vercel or Cloudflare Pages for the website and Railway or Render for the server. Vercel's free plan is for non-commercial use.
- **Decision:** Put both on Render using `render.yaml`, so there is one account. The server refuses to start live if its settings are missing, and live CORS allows only the website's address.
- **Consequences:** The free server sleeps when idle, so it is for testing only; move it to an always-on plan before real orders. The website sends `noindex` until launch. `TRUST_PROXY_HOPS` must be checked after the first deploy.

## DEC-013: Deliver in Hyderabad Only for Now
- **Date:** 2026-12-19
- **Status:** Accepted (requested by the owner)
- **Context:** The spec assumes delivery across India. The owner currently sells only in Hyderabad, with delivery in about 3 to 4 days and no change-of-mind returns.
- **Decision:** `deliversTo` in `shared/src/deliveryArea.ts` accepts PIN codes starting with 500, 501 or 502 (the owner added the outer areas the same day). It is checked when an address is saved, when an order is placed and when a quote is accepted.
- **Consequences:** The 501 and 502 codes also cover towns well outside the city. To change the area, change that one function and the wording on the delivery page. The rules for damaged artworks, cancelling and refunds on the delivery page were proposed by the assistant and accepted by the owner on 2026-12-19.
