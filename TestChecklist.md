# Verification & Test Checklist

## Automated Tests Checklist

| Test ID | Module | Scenario | Expected Result | Command | Status |
|---|---|---|---|---|---|
| TEST-001 | Server (Unit) | Server calculates product prices and shipping | Recomputes subtotal in paise, applies flat fee or free-shipping threshold correctly | `npm test -w server` (`server/tests/orders.test.ts`) | PASSED (2026-12-19) |
| TEST-002 | Server (Unit) | Concurrency: Two orders attempt to reserve same 1-of-1 artwork | 1st transaction succeeds, 2nd transaction aborts with 409 Conflict | `npm test -w server` (`server/tests/orders.test.ts`) | PASSED (2026-12-19) |
| TEST-003 | Server (Unit) | Razorpay signature verification | Valid HMAC SHA256 passes; tampered payload rejects with 400 | `npm test -w server` (`server/tests/orders.test.ts`) | PASSED (2026-12-19) |
| TEST-004 | Server (Unit) | Razorpay webhook idempotency | Duplicate event IDs are acknowledged (200 OK) without double processing | `npm test -w server` (`server/tests/orders.test.ts`) | PASSED (2026-12-19) |
| TEST-005 | Server (Unit) | Commission state machine transitions | Valid transitions (e.g. `submitted` -> `quoted` -> `accepted`) pass; invalid transitions reject | `npm test -w server` (`server/tests/commissions.test.ts`) | PASSED (2026-12-19) |
| TEST-006 | Client (Unit) | Zustand cart store: add, remove, persist | Updates items array, persists to `localStorage`, calculates client-side count | `npm test -w client` | PASSED (7/7 tests) |
| TEST-007 | Client (Unit) | Custom commission stepper form | Enforces validation at each step before allowing progression | `npm test -- client/src/features/commissions` | Scheduled Phase 4 |
| TEST-008 | Client (E2E) | Browse -> Add to Cart -> Checkout (Razorpay Test Mode) | Order placed and verified in database | `npx playwright test e2e/checkout.spec.ts` | Scheduled Phase 3 |
| TEST-009 | Client (E2E) | Submit Commission -> Admin Quote -> Customer Accept | Status advances to `advance_paid` | `npx playwright test e2e/commission.spec.ts` | Scheduled Phase 4 |
| TEST-010 | Shared (Unit) | Domain Zod schemas & integer paise rules | Validates phone, pincode, address, quotes, and enforces integer paise prices | `npm test -w shared` | PASSED (10/10 tests) |
| TEST-011 | Server (Integration) | Public catalog hides drafts, category filter, admin auth required | Only published artworks are public; slug and id filters work; no token gives 401 | `npm test -w server` | PASSED (5/5 tests, 2026-12-19) |
| TEST-012 | Client (Unit) | Admin artwork form: edit round trip, image preservation, paise conversion | Saving without edits changes nothing; other images are kept; prices are integer paise | `npm test -w client` | PASSED (4/4 tests, 2026-12-19) |
| TEST-013 | Client (Manual) | Edit artwork at phone size, then use the shop category filter | Only edited fields change; artwork appears under its category | Headless Chrome against a copy of local data | PASSED (2026-12-19) |
| TEST-014 | Server (Integration) | Availability filter; zero stock becomes sold | Available and sold are separate; drafts stay private | `npm test -w server` | PASSED (7/7 tests, 2026-12-19) |
| TEST-015 | Client (Manual) | Availability filter and image zoom at phone size | Filter switches lists; zoom, next, arrow keys, Escape and Close work | Headless Chrome against a copy of local data | PASSED (2026-12-19) |
| TEST-016 | Client (Manual) | Load more, cart, address, checkout, Razorpay window, order confirmed by webhook | Order is confirmed and stock drops | Headless Chrome with the production build, real Razorpay test keys, simulated signed webhook | PASSED (2026-12-19). A completed payment was not tested. |
| TEST-017 | Server (Integration) | Admin order steps, cancel and refund list, admin-only access | Only valid steps allowed; stock returns once; customers get 403 | `npm test -w server` | PASSED (28/28 server tests, 2026-12-19) |
| TEST-018 | Client (Manual) | Admin packs and ships an order at phone size | Customer sees shipped status and tracking | Headless Chrome against a copy of local data | PASSED (2026-12-19) |
| TEST-019 | Client (Manual) | Request, quote, accept, advance paid by webhook, at phone size | Commission becomes advance paid and shows the amount | Headless Chrome, real Razorpay test keys, simulated signed webhook | PASSED (2026-12-19). Photo upload and a completed payment were not tested. |
| TEST-020 | Client (Manual) | Full UI pass: 16 flows, then layout, image and label checks on 16 screens at phone and desktop size | No broken flows or layouts | Headless Chrome against a copy of local data | PASSED except policy links, which have no pages yet (2026-12-19). Photo upload not tested. |
| TEST-021 | Client (Manual) | Redesign: repeat TEST-020, plus 6 pages at 320, 390, 768 and 1440 px wide | No broken flows, sideways scrolling, broken images or small controls | Headless Chrome against a copy of local data | PASSED except policy links, which have no pages yet (2026-12-19) |
| TEST-022 | Client (Manual) | Sign in during a custom request, from photos, at checkout and in orders; sign out; customer opens dashboard; TEST-020 again | Nothing typed is lost; the page continues in place; customers are refused | Headless Chrome, test accounts, copy of local data | PASSED except policy links (2026-12-19). Real Google sign-in not tested. |

## Static Analysis & Quality Gate Checklist

| Check | Target | Command | Result / Evidence |
|---|---|---|---|
| TypeScript Typecheck | Shared module | `npm run typecheck -w shared` | PASSED (tsc --noEmit: 0 errors) |
| TypeScript Typecheck | Server API | `npm run typecheck -w server` | PASSED (tsc --noEmit: 0 errors) |
| TypeScript Typecheck | Client SPA | `npm run typecheck -w client` | PASSED (tsc --noEmit: 0 errors) |
| API Health Endpoint | Server API | `curl http://localhost:8080/api/v1/health` | PASSED (200 OK, service: art-store-api) |
| API Security Headers | Server API | `curl -i http://localhost:8080/api/v1/unknown` | PASSED (Helmet CSP, HSTS, RateLimit headers) |
| Production Build | Server API | `npm run build -w server` | PASSED (dist/index.js generated) |
| Production Build | Client SPA | `npm run build -w client` | PASSED (1569 modules, bundle 225 kB / 70 kB gzip) |
| Visual UI Verification | Client SPA | Browser subagent visual audit | PASSED (Home, Shop, Commissions, Cart, Admin verified) |
