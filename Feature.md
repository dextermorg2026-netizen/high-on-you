# Feature Tracking Log

| Feature ID | Phase | Title | Status | Description |
|---|---|---|---|---|
| FEAT-01 | Phase 1 | Foundation & Monorepo Setup | Completed | Monorepo (`client`, `server`, `shared`), TypeScript configs, Express skeleton with health & security middleware, Firebase Admin setup, Tailwind setup with custom design tokens, and automated test runner configured. |
| FEAT-02 | Phase 2 | Catalog & Admin Artwork CRUD | In Progress | Categories & products REST API, Admin artwork management with Cloudinary signed uploads, storefront Home, Shop, and Product detail pages. |
| FEAT-03 | Phase 3 | Cart, Server Quoting & Checkout | In Progress | Zustand persistent cart, server-side price/shipping calculation, atomic stock reservation, Razorpay integration, idempotent webhook, order confirmation email, My Orders. Built; real payment, webhook and email still to be tested with live test-mode credentials. |
| FEAT-04 | Phase 4 | Custom Commission Workflow | In Progress (built; photo upload untested) | Mobile-friendly stepper form, Cloudinary multi-ref upload, admin quote editor, accept/reject, advance payment, WIP photo sharing, balance payment, tracking. |
| FEAT-05 | Phase 5 | Admin Dashboard Polish | In Progress (orders and settings done) | Revenue metrics, order status tracking, packing slips, store settings (pause store toggle, shipping rules, COD toggle). |
| FEAT-06 | Phase 6 | Security Hardening & Rate Limiting | Pending | Audit against Section 10 security requirements, rate limits on auth/checkout/uploads, Sentry integration with PII scrubbing, input sanitization. |
| FEAT-07 | Phase 7 | Performance, SEO & PWA | Pending | Lighthouse 90+ mobile pass, dynamic OG tags, JSON-LD Product schema, sitemap, manifest, service worker offline fallback. |
| FEAT-08 | Phase 8 | Launch & Deployment Readiness | Pending | Production build validation, deployment configs (Vercel/Cloudflare + Railway/Render), go-live checklist. |
