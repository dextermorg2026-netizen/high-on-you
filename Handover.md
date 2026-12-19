# Project Handover

## 1. Project Purpose & Current State
- **Project Purpose:** Production-grade, mobile-first e-commerce website for Vybhavi (single artist) selling ready-made artwork and custom commissions, featuring Razorpay UPI payments, Firestore via Admin SDK, Cloudinary image hosting, and an admin management dashboard.
- **Current State:** Phase 1 complete. Phase 2 (catalog) is complete except image upload. Phase 3 (cart and checkout) is built and works in Razorpay test mode; see sections 4 and 5. Updated 2026-12-19.

## 2. Technology Stack & Key Dependencies
- **Monorepo:** npm workspaces with `client`, `server`, and `shared`.
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, Zustand, React Router, React Hook Form, Zod.
- **Backend:** Node.js, Express, TypeScript, Zod, Firebase Admin SDK, Razorpay SDK, Cloudinary SDK, Helmet, CORS, express-rate-limit.
- **Database / Auth:** Firestore, Firebase Auth (Client denied direct Firestore access; Express Admin SDK is the sole interface).

## 3. Git Branch & Working Tree Status
- **Git Status:** Repository initialized on `main`, with local commits only; no remote push has been made.

## 4. Completed Work
- Ingested and analyzed `PROJECT_SPEC.md` and `AI_PROTOCOL.md`.
- Authored the core documentation framework (`Constraints.md`, `Architecture.md`, `Flow.md`, `Decisions.md`, `Feature.md`, `TestChecklist.md`, `Rollback.md`, `Bug.md`).
- **Phase 1: Foundation (FEAT-01) - Completed:**
  - npm workspaces initialized (`shared`, `server`, `client`).
  - Strict TypeScript configurations across all workspaces (`tsconfig.base.json`, workspace tsconfigs).
  - `shared` package: Defined domain types and Zod schemas (`IndianPhoneSchema`, `IndianPincodeSchema`, `AddressSchema`, `ProductCreateSchema`, etc.).
  - `server` package: Express skeleton with Helmet security headers, CORS allowlist, rate limiting, and `/api/v1/health` endpoint.
  - `client` package: Vite + React 18 + Tailwind CSS with custom pastel design tokens, typography, Navbar, BottomTabBar, and route structure.
  - Automated testing: Configured `npm test` running Node 22 native test runner with `tsx`.
  - Quality verification: Static type checking passed across all 3 workspaces, production builds passed, automated unit tests passed (17 tests), and visual UI verification passed via browser audit.

- **Phase 2: Catalog (FEAT-02) - Partly done:**
  - Server: product, category and settings endpoints (public and admin), upload signing endpoint, and a `DataStore` layer (`server/src/lib/db.ts`) that uses Firestore, or a local JSON file when Firebase credentials are absent.
  - Client: Home, Shop, Product, Account (dev sign-in) and Admin (artworks, categories) pages use the API.
  - Fixed BUG-001 and BUG-002; added `server/tests/catalog.test.ts`.
  - Admin artwork edit form, including status (published, draft, hidden, sold). Form logic is in `client/src/features/admin/productForm.ts`.
  - Shop availability filter (Available / Sold) and full-screen image zoom (`client/src/components/ImageZoom.tsx`).
  - Firestore composite indexes in `firestore.indexes.json` (not yet deployed or tested against a real project).
- **Phase 3: Cart and checkout (FEAT-03) - Built:**
  - Server: saved addresses (`/me`), server-side totals, orders with stock reservation, Razorpay payment, signature check, webhook, 30-minute expiry, confirmation email (logged only until Resend is set up).
  - Client: cart quantities and removal, checkout, My Orders, order page with retry and cancel, "load more" in the shop.

- **Admin orders (part of FEAT-05) - Built:** list by status, pack, ship with tracking, deliver, cancel, and a "Refund needed" list. Refunds are made in the Razorpay dashboard, then marked as refunded here.
- **Phase 4: Commissions (FEAT-04) - Built:** request form, quotes, accept or decline, advance and balance payments, messages, progress photos, shipping, and an admin inbox. Each payment is an ordinary order linked by `commissionId`.
- **Settings screen (part of FEAT-05) - Built:** pause store, shipping, cash on delivery, advance, announcement, WhatsApp number, mediums.
- **Photo upload - Built, not tested:** signed for format and folder, 10 MB limit in the browser, several photos per artwork. Needs Cloudinary credentials.

## 5. Pending Work
- **Photo upload:** Cloudinary accepts the key, but the key lacks permission to create images (403 on 2026-12-19). Retest after the owner changes it.
- **Size presets:** not editable in the settings screen yet.
- **Rest of FEAT-05:** revenue stats, packing slips, emails when a shop order ships.
- **Artist emails:** set `ADMIN_EMAIL` in `server/.env` to receive commission requests and messages.
- **Real sign-in:** Google sign-in is built but not yet tested with the real project (`vybs-studio`). It turns on when `VITE_FIREBASE_API_KEY` is set in `client/.env`; the server also needs the service account. Until then both use test accounts. To give someone the dashboard, they sign in once, then run `npm run make-admin -w server -- their@email`.
- **Policy pages:** Privacy, Terms, Shipping and Returns, About and Contact need content from the owner. Razorpay requires them.
- **Admin artwork list:** shows the newest 60 only.
- **Before deploying:** set Express `trust proxy` for the chosen host. Without it, all customers behind the host's proxy share one rate limit.
- **Firestore:** deploy rules and indexes once the Firebase project exists: `firebase deploy --only firestore`.
- **Not yet tested for real:** a completed Razorpay payment, its webhook, and sending email. The webhook was tested with simulated signed events.

## 6. Known Discoveries & Unresolved Questions
- **Brand name:** `vybs.studio`, chosen by the owner on 2026-12-19. The artist is still called Vybhavi in the copy. `PROJECT_SPEC.md` still has the `{{SITE_NAME}}` placeholder. Internal package names (`@art-store/*`) and browser storage keys are unchanged, so saved carts keep working.
- **Tailwind CSS version:** Tailwind v3.4 configured and verified.
- **Node test runner:** Node v22.21.0 built-in test runner with `tsx` executes unit tests swiftly with zero external test framework bloat.
- **Credentials:** Cloudinary, Resend, the Razorpay webhook secret and the client Firebase values are blank, so real uploads, email and sign-in cannot be tested yet.
- **Local demo data:** "Sunset over Ghats" stores a category slug instead of an id, so the Canvas Paintings filter does not show it. Edit it in the admin page and pick the category to fix it.
- **Whole-rupee prices:** The owner only charges whole rupees, so the admin price field rejects paise. Amounts are still stored as integer paise, which Razorpay requires.

## 7. Exact Next Steps for Next Session
1. Test photo upload with Cloudinary credentials.
2. Add Firebase sign-in once the project exists.
3. Write the policy pages with the owner.
