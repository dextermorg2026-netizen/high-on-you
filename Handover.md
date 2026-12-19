# Project Handover

## 1. Project Purpose & Current State
- **Project Purpose:** Production-grade, mobile-first e-commerce website for Vybhavi (single artist) selling ready-made artwork and custom commissions, featuring Razorpay UPI payments, Firestore via Admin SDK, Cloudinary image hosting, and an admin management dashboard.
- **Current State:** Phase 1 complete. Phase 2 (catalog and admin artwork CRUD) is partly built; see sections 4 and 5. Updated 2026-12-19.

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

## 5. Pending Work
- **Rest of Phase 2:** image upload in the admin form (it takes a pasted URL today).
- **Shop paging:** the shop loads only the first 24 artworks per filter. The API returns `nextCursor`, but there is no "load more" button yet.
- **Cloudinary:** signed uploads do not yet restrict file format or size, which the spec requires.
- **Firestore:** deploy rules and indexes once the Firebase project exists: `firebase deploy --only firestore`.
- **Phase 3 groundwork exists but is unused and untested:** `server/src/lib/razorpay.ts`, `server/src/lib/email.ts`.

## 6. Known Discoveries & Unresolved Questions
- **Brand name:** Set as placeholder `{{SITE_NAME}}` in spec (artist: Vybhavi; Instagram: `artsyvybhs`, `viby.art`). Defaulting to "Vybhavi Art".
- **Tailwind CSS version:** Tailwind v3.4 configured and verified.
- **Node test runner:** Node v22.21.0 built-in test runner with `tsx` executes unit tests swiftly with zero external test framework bloat.
- **Credentials:** Cloudinary, Resend, the Razorpay webhook secret and the client Firebase values are blank, so real uploads, email and sign-in cannot be tested yet.
- **Local demo data:** "Sunset over Ghats" stores a category slug instead of an id, so the Canvas Paintings filter does not show it. Edit it in the admin page and pick the category to fix it.
- **Whole-rupee prices:** The owner only charges whole rupees, so the admin price field rejects paise. Amounts are still stored as integer paise, which Razorpay requires.

## 7. Exact Next Steps for Next Session
1. Add image upload with format and size limits (needs Cloudinary credentials to test).
2. Add "load more" to the shop.
3. Start FEAT-03. Order code that takes the last item must also set the artwork status to `sold` (see DEC-007).
