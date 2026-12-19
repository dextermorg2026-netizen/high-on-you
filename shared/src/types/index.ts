// Domain Types for Art & Craft E-commerce

export type ProductType = "ready" | "made_to_order";
export type ProductStatus = "draft" | "published" | "sold" | "hidden";

export interface ProductImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
  alt: string;
}

export interface ProductDimensions {
  width: number;
  height: number;
  unit: "cm" | "in";
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  tags: string[];
  type: ProductType;
  price: number; // integer paise
  compareAtPrice?: number; // integer paise
  stock: number; // integer (1 for one-off paintings)
  status: ProductStatus;
  images: ProductImage[];
  dimensions: ProductDimensions;
  medium: string; // e.g. "Acrylic on canvas"
  framed: boolean;
  weightGrams?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  coverImage?: string;
}

export interface Address {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export type UserRole = "customer" | "admin";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  addresses: Address[];
  role: UserRole;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  titleSnapshot: string;
  priceSnapshot: number; // integer paise
  qty: number;
  imageSnapshot: string;
}

/** Server-calculated cart totals, all in integer paise. */
export interface CheckoutQuote {
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  codFee: number;
  total: number;
}

export type PaymentMethod = "razorpay" | "cod";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface OrderTracking {
  courier: string;
  trackingId: string;
  url?: string;
}

export interface StatusHistoryEntry {
  status: string;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string; // e.g. VB-2025-0001
  userId: string;
  items: OrderItem[];
  subtotal: number; // paise
  shippingFee: number; // paise
  codFee?: number; // paise, cash on delivery only
  total: number; // paise
  shippingAddress: Address;
  payment: {
    method: PaymentMethod;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    status: PaymentStatus;
  };
  status: OrderStatus;
  tracking?: OrderTracking;
  statusHistory: StatusHistoryEntry[];
  reservedUntil?: string; // unpaid orders hold stock until then
  source: "cart" | "commission";
  commissionId?: string;
  commissionPart?: CommissionPart;
  createdAt: string;
  updatedAt: string;
}

/** Which of a commission's two payments an order is for. */
export type CommissionPart = "advance" | "balance";

export type CommissionStatus =
  | "submitted"
  | "quoted"
  | "accepted"
  | "rejected"
  | "expired"
  | "advance_paid"
  | "in_progress"
  | "ready"
  | "paid_full"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface CommissionReferenceImage {
  url: string;
  publicId: string;
}

export interface CommissionQuote {
  price: number; // paise
  advancePercent: number; // e.g. 50
  estimatedDays: number;
  note?: string;
  quotedAt: string;
  validUntil: string;
}

export interface CommissionMessage {
  from: "customer" | "admin";
  text: string;
  at: string;
}

export interface CommissionProgressImage {
  url: string;
  caption?: string;
  at: string;
}

export interface CustomRequest {
  id: string;
  requestNumber: string;
  userId: string;
  description: string;
  referenceImages: CommissionReferenceImage[];
  size: string;
  medium: string;
  framed: boolean;
  deadline?: string;
  status: CommissionStatus;
  quote?: CommissionQuote;
  messages: CommissionMessage[];
  progressImages: CommissionProgressImage[];
  orderId?: string; // latest payment order
  paidOrderIds: string[];
  amountPaid: number; // paise
  shippingAddress?: Address;
  tracking?: OrderTracking;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface SizePreset {
  label: string;
  width: number;
  height: number;
  unit: "cm" | "in";
}

export interface SiteSettings {
  shippingRules: {
    flatFee: number; // paise
    freeAboveAmount: number; // paise
  };
  codEnabled: boolean;
  codFee: number; // paise
  commissionAdvancePercentDefault: number;
  announcementBar?: string;
  whatsappNumber?: string;
  instagramLinks: string[];
  sizePresets: SizePreset[];
  mediumOptions: string[];
  storeOpen: boolean;
}

export interface WebhookEvent {
  id: string; // Razorpay event id, used as idempotency key
  type: string;
  processedAt: string;
}

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
}

// Standard API response envelopes
export interface ApiSuccess<T> {
  data: T;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
