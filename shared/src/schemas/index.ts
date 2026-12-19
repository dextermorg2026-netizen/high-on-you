import { z } from "zod";
import { DELIVERY_AREA_MESSAGE, deliversTo } from "../deliveryArea";

// Phone number: standard 10 digit Indian mobile number (optionally with +91)
export const IndianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91[\s-]?)?[6789]\d{9}$/, "Please enter a valid 10-digit Indian mobile number");

// Pincode: 6 digits
export const IndianPincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Please enter a valid 6-digit Indian PIN code");

// Address Schema
export const AddressSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: IndianPhoneSchema,
  line1: z.string().trim().min(5, "Address line 1 must be at least 5 characters").max(150),
  line2: z.string().trim().max(150).optional(),
  city: z.string().trim().min(2, "City is required").max(60),
  state: z.string().trim().min(2, "State is required").max(60),
  pincode: IndianPincodeSchema,
  isDefault: z.boolean().default(false),
});

export const AddressCreateSchema = AddressSchema.omit({ id: true }).extend({
  pincode: IndianPincodeSchema.refine(deliversTo, DELIVERY_AREA_MESSAGE),
});
export const AddressUpdateSchema = AddressCreateSchema.partial();

export const ProfileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: IndianPhoneSchema.optional(),
});

// Checkout Quote Schema
export const CheckoutQuoteItemSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  qty: z.number().int().min(1, "Quantity must be at least 1"),
});

export const CheckoutQuoteRequestSchema = z.object({
  items: z.array(CheckoutQuoteItemSchema).min(1, "Cart cannot be empty").max(20, "Too many items in one order"),
  addressId: z.string().optional(),
  paymentMethod: z.enum(["razorpay", "cod"]).default("razorpay"),
});

// Create Order Schema
export const CreateOrderRequestSchema = z.object({
  items: z.array(CheckoutQuoteItemSchema).min(1, "Cart cannot be empty").max(20, "Too many items in one order"),
  addressId: z.string().min(1, "Shipping address is required"),
  paymentMethod: z.enum(["razorpay", "cod"]),
});

// Payment Verification Schema
export const PaymentVerifyRequestSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  razorpayOrderId: z.string().min(1, "Razorpay Order ID is required"),
  razorpayPaymentId: z.string().min(1, "Razorpay Payment ID is required"),
  razorpaySignature: z.string().min(1, "Razorpay signature is required"),
});

// Custom Commission Request Submission Schema
export const CommissionCreateRequestSchema = z.object({
  description: z.string().trim().min(10, "Please provide at least a 10 character description").max(2000),
  referenceImages: z
    .array(
      z.object({
        url: z.string().url("Valid image URL required"),
        publicId: z.string().min(1),
      })
    )
    .max(5, "Maximum 5 reference images allowed")
    .default([]), // the spec allows a description on its own
  size: z.string().trim().min(2, "Size is required"),
  medium: z.string().trim().min(2, "Medium is required"),
  framed: z.boolean().default(false),
  deadline: z.string().optional(), // ISO date string preferred
});

export const CommissionAcceptRequestSchema = z.object({
  addressId: z.string().min(1, "Delivery address is required"),
});

// Admin Quote Submission Schema
export const AdminQuoteRequestSchema = z.object({
  price: z.number().int().min(100).multipleOf(100, "Price must be in whole rupees"), // paise
  advancePercent: z.number().int().min(10).max(100).default(50),
  estimatedDays: z.number().int().positive("Estimated days must be at least 1"),
  note: z.string().trim().max(1000).optional(),
  validUntilDays: z.number().int().min(1).max(30).default(7),
});

// Commission Message Schema
export const CommissionMessageRequestSchema = z.object({
  text: z.string().trim().min(1, "Message cannot be empty").max(1500),
});

// Product Management Schemas
export const ProductImageSchema = z.object({
  url: z.string().url(),
  publicId: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().trim().min(1).max(150),
});

export const ProductCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(5000),
  categoryId: z.string().min(1),
  tags: z.array(z.string().trim()).default([]),
  type: z.enum(["ready", "made_to_order"]).default("ready"),
  price: z.number().int().positive("Price must be in positive paise"),
  compareAtPrice: z.number().int().positive().optional(),
  stock: z.number().int().min(0).default(1),
  status: z.enum(["draft", "published", "sold", "hidden"]).default("draft"),
  images: z.array(ProductImageSchema).min(1, "At least one product image is required"),
  dimensions: z.object({
    width: z.number().positive(),
    height: z.number().positive(),
    unit: z.enum(["cm", "in"]).default("cm"),
  }),
  medium: z.string().trim().min(2).max(80),
  framed: z.boolean().default(false),
  weightGrams: z.number().int().positive().optional(),
});

export const ProductUpdateSchema = ProductCreateSchema.partial();

// Product List Query Schema (storefront + admin browsing)
export const ProductListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.string().trim().min(1).optional(),
  status: z.enum(["draft", "published", "sold", "hidden"]).optional(),
  type: z.enum(["ready", "made_to_order"]).optional(),
  // Storefront only; admin lists filter by status instead.
  availability: z.enum(["available", "sold"]).default("available"),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(60).default(24),
});

// Category Management Schemas
export const CategoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase, alphanumeric, hyphen-separated"),
  sortOrder: z.number().int().min(0).default(0),
  coverImage: z.string().url().optional(),
});

export const CategoryUpdateSchema = CategoryCreateSchema.partial();

// Cloudinary Signed Upload Request Schema
export const UploadSignRequestSchema = z.object({
  folder: z.enum(["products", "commissions"]),
});

// Admin Order Management Schemas
export const AdminOrderListQuerySchema = z.object({
  status: z
    .enum(["pending_payment", "confirmed", "packed", "shipped", "delivered", "cancelled", "refunded"])
    .optional(),
  needsRefund: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  cursor: z.string().optional(),
});

export const AdminOrderStatusUpdateSchema = z.object({
  status: z.enum([
    "pending_payment",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ]),
  note: z.string().trim().max(500).optional(),
});

export const AdminOrderTrackingSchema = z.object({
  courier: z.string().trim().min(2).max(60),
  trackingId: z.string().trim().min(2).max(80),
  // https only: this is shown to customers as a link.
  url: z.string().url().startsWith("https://", "Use a link starting with https://").optional(),
});

export const AdminRefundRequestSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

// Admin Commission Status Update Schema
const CommissionStatusSchema = z.enum([
  "submitted",
  "quoted",
  "accepted",
  "rejected",
  "expired",
  "advance_paid",
  "in_progress",
  "ready",
  "paid_full",
  "shipped",
  "delivered",
  "cancelled",
]);

export const AdminCommissionListQuerySchema = z.object({
  status: CommissionStatusSchema.optional(),
  cursor: z.string().optional(),
});

export const AdminCommissionStatusUpdateSchema = z.object({
  status: CommissionStatusSchema,
  note: z.string().trim().max(500).optional(),
});

export const AdminProgressImageSchema = z.object({
  url: z.string().url(),
  publicId: z.string().min(1),
  caption: z.string().trim().max(200).optional(),
});

// Site Settings Partial Update
export const SiteSettingsUpdateSchema = z.object({
  shippingRules: z
    .object({
      flatFee: z.number().int().min(0),
      freeAboveAmount: z.number().int().min(0),
    })
    .partial()
    .optional(),
  codEnabled: z.boolean().optional(),
  codFee: z.number().int().min(0).optional(),
  commissionAdvancePercentDefault: z.number().int().min(10).max(100).optional(),
  announcementBar: z.string().max(200).optional(),
  whatsappNumber: IndianPhoneSchema.or(z.literal("")).optional(),
  instagramLinks: z.array(z.string().url()).optional(),
  sizePresets: z
    .array(
      z.object({
        label: z.string(),
        width: z.number().positive(),
        height: z.number().positive(),
        unit: z.enum(["cm", "in"]),
      })
    )
    .optional(),
  mediumOptions: z.array(z.string()).optional(),
  storeOpen: z.boolean().optional(),
});

// Site Settings Schema
export const SiteSettingsSchema = z.object({
  shippingRules: z.object({
    flatFee: z.number().int().min(0),
    freeAboveAmount: z.number().int().min(0),
  }),
  codEnabled: z.boolean(),
  codFee: z.number().int().min(0),
  commissionAdvancePercentDefault: z.number().int().min(10).max(100),
  announcementBar: z.string().max(200).optional(),
  whatsappNumber: IndianPhoneSchema.optional(),
  instagramLinks: z.array(z.string().url()).default([]),
  sizePresets: z.array(
    z.object({
      label: z.string(),
      width: z.number().positive(),
      height: z.number().positive(),
      unit: z.enum(["cm", "in"]),
    })
  ),
  mediumOptions: z.array(z.string()),
  storeOpen: z.boolean(),
});
