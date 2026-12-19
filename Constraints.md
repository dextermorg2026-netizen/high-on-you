# Project Constraints & Guardrails

## 1. Protected Files & Prohibited Operations
- **Do not modify without explicit user approval:**
  - `PROJECT_SPEC.md` (authoritative specification)
  - `AI_PROTOCOL.md` (engineering rules and standards)
- **Prohibited Operations:**
  - Never allow direct client read or write access to Firestore. All access must be routed through the Node.js/Express server using the Firebase Admin SDK.
  - Never store or commit API keys, secrets, or credentials (`.env`, `.env.local`, service account JSONs). Use `.env.example` templates only.
  - Never trust the client for pricing, discounts, shipping fees, stock availability, or user role verification.
  - Never perform destructive git commands (`git reset --hard`, `git push --force`) or file deletions without user consent.
  - Never alter existing user-authored logic without explanation and confirmation.

## 2. Technology Stack Constraints (Fixed - No Substitutions)
| Component | Permitted Technology | Notes |
|---|---|---|
| Frontend | React 18 + Vite + TypeScript | Strict TypeScript mode |
| Styling | Tailwind CSS | Mobile-first, custom pastel palette |
| Routing | React Router (v6+) | SPA with route-level code splitting |
| State Management | TanStack Query + Zustand | Zustand for cart (persisted in localStorage) |
| Forms & Validation | React Hook Form + Zod | Client + Server schema validation |
| PWA | vite-plugin-pwa | Service worker, manifest, offline fallback |
| Backend | Node.js + Express + TypeScript | REST API at `/api/v1` |
| Database | Firestore via Firebase Admin SDK | Deny all client access (`allow read, write: if false;`) |
| Authentication | Firebase Auth | Google Sign-In + Phone OTP, Admin via Custom Claim |
| Payments | Razorpay | Webhooks idempotent, signature verified, INR paise |
| Image Management | Cloudinary | Signed uploads only; restricted formats and sizes |
| Email Service | Resend / Nodemailer | Transactional notifications |
| Error Monitoring | Sentry | PII scrubbing enabled |

## 3. Security Constraints (Mandatory - Section 10 of Spec)
- **Data integrity:** Prices and totals must always be represented as integers in paise (1 INR = 100 paise). Floating-point currency calculations are strictly prohibited.
- **Stock integrity:** One-off original artworks require concurrency locking via Firestore transactions to prevent overselling.
- **Payment verification:** Razorpay signature check must occur on both return redirect and webhook receiver. Webhooks must be idempotent using stored event IDs.
- **Upload security:** Client must obtain a short-lived signature from `/api/v1/uploads/sign` before uploading directly to Cloudinary. No Cloudinary API secret on the client.
- **Admin authorization:** Admin endpoints must verify the Firebase ID token and require `admin: true` in token custom claims.

## 4. Design & UX Constraints
- **Primary device target:** Mobile viewport (approx 85% traffic). Touch targets must be >= 44px.
- **Color tokens:** Follow exact palette (`--bg: #FFFFFF`, `--surface: #FAF7F8`, `--text: #1F1F24`, `--muted: #6B6B76`, `--border: #ECE7EA`, `--pink: #F4C6D7`, `--pink-deep: #E58FB0`, `--blue: #BFD7EA`, `--blue-deep: #6C9BC4`).
- **Typography:** Soft serif headings (e.g. Fraunces / DM Serif Display), Inter body. Minimum 14px body text, 16px default on mobile.
- **Accessibility:** WCAG AA contrast, alt text on all artworks, visible focus indicators, respect `prefers-reduced-motion`.
