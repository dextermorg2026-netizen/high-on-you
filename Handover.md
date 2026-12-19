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
  - Firestore composite indexes in `firestore.indexes.json`: all 16 built in `vybs-studio` (2026-12-19).
- **Phase 3: Cart and checkout (FEAT-03) - Built:**
  - Server: saved addresses (`/me`), server-side totals, orders with stock reservation, Razorpay payment, signature check, webhook, 30-minute expiry, confirmation email (logged only until Resend is set up).
  - Client: cart quantities and removal, checkout, My Orders, order page with retry and cancel, "load more" in the shop.

- **Admin orders (part of FEAT-05) - Built:** list by status, pack, ship with tracking, deliver, cancel, and a "Refund needed" list. Refunds are made in the Razorpay dashboard, then marked as refunded here.
- **Phase 4: Commissions (FEAT-04) - Built:** request form, quotes, accept or decline, advance and balance payments, messages, progress photos, shipping, and an admin inbox. Each payment is an ordinary order linked by `commissionId`.
- **Settings screen (part of FEAT-05) - Built:** pause store, shipping, cash on delivery, advance, announcement, WhatsApp number, mediums.
- **Photo upload:** signed for format and folder, 10 MB limit in the browser, several photos per artwork. Signed uploads to both folders succeeded on 2026-12-19; uploading through the dashboard itself is not yet confirmed.

## 5. Pending Work
- **Replace before launch:** the Firebase service account key (`f62ab18f57`) and the Cloudinary secret were pasted in chat. Create new ones, update `server/.env`, then delete the old ones.
- **Size presets:** not editable in the settings screen yet.
- **Rest of FEAT-05:** revenue stats, packing slips, emails when a shop order ships.
- **Artist emails:** set `ADMIN_EMAIL` in `server/.env` to receive commission requests and messages.
- **Real sign-in:** on with the real project (`vybs-studio`); the owner signed in with Google and was made admin on 2026-12-19. To give someone else admin: `npm run make-admin -w server -- email` after they have signed in once, then they sign out and in.
- **Policy pages:** written 2026-12-19 (`client/src/features/info/InfoPages.tsx`). The owner gave: no returns, Hyderabad only, 3 to 4 days. Everything else on damage, cancelling, refunds and advances was proposed wording, accepted by the owner the same day. The owner wants to stay in test mode for now. Contact has Instagram only; a WhatsApp number added in Settings appears by itself.
- **Admin artwork list:** shows the newest 60 only.
- **Deploy:** test site on Render from `render.yaml` since 2026-12-19: https://vybs-studio.onrender.com and https://vybs-studio-api.onrender.com. Pushing to `main` (github.com/dextermorg2026-netizen/high-on-you, public by the owner's choice) redeploys it. Right after the first deploy Render returned 404 for some files, so check every page file after each deploy. Still to do: confirm rate limits count each visitor separately (`TRUST_PROXY_HOPS`), set the Razorpay webhook. At launch: always-on plan and remove `noindex`.
- **Package warnings:** safe fixes applied 2026-12-19. `vite`, `zod` and `react-router-dom` still need major upgrades, with a full retest.
- **Firestore:** live in asia-south1. The deny-all rules are published and outside reads return 403. The indexes were added in the console, not with the Firebase CLI.
- **Not yet tested for real:** a completed Razorpay payment, its webhook, and sending email. The webhook was tested with simulated signed events.

## 6. Known Discoveries & Unresolved Questions
- **Brand name:** `vybs.studio`, chosen by the owner on 2026-12-19. The artist is still called Vybhavi in the copy. `PROJECT_SPEC.md` still has the `{{SITE_NAME}}` placeholder. Internal package names (`@art-store/*`) and browser storage keys are unchanged, so saved carts keep working.
- **Tailwind CSS version:** Tailwind v3.4 configured and verified.
- **Node test runner:** Node v22.21.0 built-in test runner with `tsx` executes unit tests swiftly with zero external test framework bloat.
- **Credentials:** Resend and the Razorpay webhook secret are blank, so real email and webhooks cannot be tested yet.
- **Local demo data:** "Sunset over Ghats" stores a category slug instead of an id, so the Canvas Paintings filter does not show it. Edit it in the admin page and pick the category to fix it.
- **Whole-rupee prices:** The owner only charges whole rupees, so the admin price field rejects paise. Amounts are still stored as integer paise, which Razorpay requires.

## 7. Exact Next Steps for Next Session
1. Confirm the first real artwork can be added with photos from the dashboard.
2. Replace the two shared secrets (see Pending Work).
3. Write the policy pages with the owner.
