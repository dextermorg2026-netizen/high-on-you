# System Architecture

## 1. Overview
The system is a production-grade, mobile-first e-commerce platform designed for a single artist (Vybhavi) selling ready-made artwork (canvas paintings, sketches) and custom commissions.

The repository is structured as a monorepo containing:
- `client/`: React 18 + Vite + TypeScript storefront and admin dashboard.
- `server/`: Node.js + Express + TypeScript REST API (`/api/v1`).
- `shared/`: Shared TypeScript types, interfaces, enums, and Zod schemas shared between client and server.

```
/
├── client/                 # React storefront + admin (/admin routes)
│   ├── src/
│   │   ├── app/            # Router, global providers, root layout
│   │   ├── features/       # Feature-driven modules (catalog, cart, checkout, commissions, orders, auth, admin)
│   │   ├── components/     # Shared UI primitives (buttons, modals, badges, inputs)
│   │   ├── lib/            # API client (Axios/fetch), Firebase client, Cloudinary helpers
│   │   └── styles/         # Tailwind CSS entry, theme variables
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── routes/         # Express router endpoints
│   │   ├── controllers/    # Route controllers
│   │   ├── services/       # Business logic (orders, payments, commissions, uploads, email)
│   │   ├── middleware/     # Auth, admin, validation, rateLimit, error handling
│   │   ├── schemas/        # Server-side Zod validation schemas
│   │   ├── lib/            # Firebase Admin SDK, Razorpay instance, Cloudinary config
│   │   └── index.ts        # Express entry point
│   └── tsconfig.json
├── shared/                 # Common TS types and Zod schemas
├── firebase.json           # Firebase CLI config (rules and indexes)
├── firestore.indexes.json  # Composite indexes for product filters and sorting
├── firestore.rules         # Locked down security rules (deny all direct client access)
├── .github/workflows/      # CI pipelines
└── README.md
```

## 2. Component Responsibilities

### 2.1 Storefront (`client`)
- Mobile-first responsive UI adhering to the calm, pastel art-first design system.
- Bottom tab navigation for mobile devices (`Home`, `Shop`, `Custom`, `Orders`, `Account`).
- Zustand store for shopping cart state, synchronized to `localStorage`.
- TanStack Query for server state caching and optimistic updates.
- Step-by-step custom commission form with reference image uploads via signed Cloudinary URLs.
- Admin dashboard (`/admin`) for product management, commission quoting, order status progression, and store settings.

### 2.2 Backend (`server`)
- Express REST API with strict Zod validation on incoming request bodies, query parameters, and route parameters.
- Security middleware: `helmet`, strict CORS allowlist, and `express-rate-limit` (tuned specifically for auth, checkout, and uploads).
- Firebase Admin SDK for:
  - Verifying customer Firebase ID tokens.
  - Verifying the `admin: true` custom claim for administrative routes.
  - Full read/write access to Firestore collections.
- Razorpay API integration for order generation, signature verification, and webhook event handling (`payment.captured`, `payment.failed`).
- Cloudinary signed upload generation, generating short-lived upload signatures restricted to specific folders, mime types, and size constraints.
- Transactional email dispatch via Resend / Nodemailer.

### 2.3 Shared Module (`shared`)
- Exports TypeScript interfaces for domain entities: `Product`, `Category`, `User`, `Order`, `CustomRequest`, `SiteSettings`.
- Exports Zod schemas utilized by both React Hook Form on the frontend and Express request validation on the backend.

## 3. Database Schema (Firestore Collections)

### `products`
```typescript
interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  tags: string[];
  type: "ready" | "made_to_order";
  price: number;              // integer paise
  compareAtPrice?: number;    // integer paise
  stock: number;              // 1 for original paintings
  status: "draft" | "published" | "sold" | "hidden";
  images: Array<{
    url: string;
    publicId: string;
    width: number;
    height: number;
    alt: string;
  }>;
  dimensions: {
    width: number;
    height: number;
    unit: "cm" | "in";
  };
  medium: string;             // e.g. "Acrylic on canvas"
  framed: boolean;
  weightGrams?: number;
  createdAt: string;          // ISO string or Timestamp
  updatedAt: string;
}
```

### `categories`
```typescript
interface Category {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  coverImage?: string;
}
```

### `users`
```typescript
interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  addresses: Array<{
    id: string;
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }>;
  role: "customer" | "admin";
  createdAt: string;
}
```

### `orders`
```typescript
interface Order {
  id: string;
  orderNumber: string;        // e.g. VB-2025-0001
  userId: string;
  items: Array<{
    productId: string;
    titleSnapshot: string;
    priceSnapshot: number;    // integer paise
    qty: number;
    imageSnapshot: string;
  }>;
  subtotal: number;           // paise
  shippingFee: number;        // paise
  total: number;              // paise
  shippingAddress: Address;
  payment: {
    method: "razorpay" | "cod";
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    status: "pending" | "paid" | "failed" | "refunded";
  };
  status: "pending_payment" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "refunded";
  tracking?: {
    courier: string;
    trackingId: string;
    url?: string;
  };
  statusHistory: Array<{
    status: string;
    at: string;
    note?: string;
  }>;
  source: "cart" | "commission";
  commissionId?: string;
  createdAt: string;
  updatedAt: string;
}
```

### `customRequests` (Commissions)
```typescript
interface CustomRequest {
  id: string;
  requestNumber: string;
  userId: string;
  description: string;
  referenceImages: Array<{
    url: string;
    publicId: string;
  }>;
  size: string;
  medium: string;
  framed: boolean;
  deadline?: string;
  status: "submitted" | "quoted" | "accepted" | "rejected" | "expired"
        | "advance_paid" | "in_progress" | "ready" | "paid_full"
        | "shipped" | "delivered" | "cancelled";
  quote?: {
    price: number;            // paise
    advancePercent: number;   // e.g. 50
    estimatedDays: number;
    note?: string;
    quotedAt: string;
    validUntil: string;
  };
  messages: Array<{
    from: "customer" | "admin";
    text: string;
    at: string;
  }>;
  progressImages: Array<{
    url: string;
    caption?: string;
    at: string;
  }>;
  orderId?: string;
  statusHistory: Array<{
    status: string;
    at: string;
    note?: string;
  }>;
  createdAt: string;
  updatedAt: string;
}
```

### `settings` (Doc: `site`)
```typescript
interface SiteSettings {
  shippingRules: {
    flatFee: number;          // paise
    freeAboveAmount: number;  // paise
  };
  codEnabled: boolean;
  codFee: number;             // paise
  commissionAdvancePercentDefault: number;
  announcementBar?: string;
  whatsappNumber?: string;
  instagramLinks: string[];
  sizePresets: Array<{
    label: string;
    width: number;
    height: number;
    unit: "cm" | "in";
  }>;
  mediumOptions: string[];
  storeOpen: boolean;
}
```

## 4. Integration Boundaries & External Services
- **Firebase Auth:** Issues JWT tokens to users; verified by `firebase-admin` on the server.
- **Firestore:** Cloud NoSQL database accessed exclusively by backend server via Admin SDK.
- **Razorpay:** Payment gateway for UPI, Netbanking, Debit/Credit cards. Signature validation on both redirect and webhooks.
- **Cloudinary:** Media asset store with automated format conversion (WebP/AVIF) and dynamic resizing.
- **Resend:** Transactional email for order confirmation, quote updates, and shipping alerts.
