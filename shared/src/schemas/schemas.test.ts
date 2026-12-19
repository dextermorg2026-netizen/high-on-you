import test, { describe } from "node:test";
import assert from "node:assert/strict";
import {
  IndianPhoneSchema,
  IndianPincodeSchema,
  AddressSchema,
  CheckoutQuoteRequestSchema,
  CommissionCreateRequestSchema,
  ProductCreateSchema,
} from "./index";

describe("Shared Domain Schemas & Security Invariants", () => {
  describe("IndianPhoneSchema", () => {
    test("validates correct 10-digit Indian mobile numbers", () => {
      assert.doesNotThrow(() => IndianPhoneSchema.parse("9876543210"));
      assert.doesNotThrow(() => IndianPhoneSchema.parse("+919876543210"));
      assert.doesNotThrow(() => IndianPhoneSchema.parse("+91 8765432109"));
    });

    test("rejects invalid numbers or international codes", () => {
      assert.throws(() => IndianPhoneSchema.parse("1234567890")); // doesn't start with 6,7,8,9
      assert.throws(() => IndianPhoneSchema.parse("abcdefghij"));
      assert.throws(() => IndianPhoneSchema.parse("98765")); // too short
    });
  });

  describe("IndianPincodeSchema", () => {
    test("validates valid 6-digit Indian postal PIN codes", () => {
      assert.doesNotThrow(() => IndianPincodeSchema.parse("560001"));
      assert.doesNotThrow(() => IndianPincodeSchema.parse("110001"));
    });

    test("rejects invalid pincodes starting with 0 or having wrong length", () => {
      assert.throws(() => IndianPincodeSchema.parse("012345"));
      assert.throws(() => IndianPincodeSchema.parse("56000"));
      assert.throws(() => IndianPincodeSchema.parse("5600019"));
    });
  });

  describe("AddressSchema", () => {
    test("validates complete shipping address", () => {
      const validAddress = {
        name: "Rohit Sharma",
        phone: "9876543210",
        line1: "Flat 402, Lotus Residency, Indiranagar",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560038",
        isDefault: true,
      };
      const parsed = AddressSchema.parse(validAddress);
      assert.equal(parsed.name, "Rohit Sharma");
      assert.equal(parsed.pincode, "560038");
    });
  });

  describe("CheckoutQuoteRequestSchema", () => {
    test("validates quote requests with positive quantities", () => {
      const validQuote = {
        items: [{ productId: "art-1", qty: 1 }],
        paymentMethod: "razorpay" as const,
      };
      assert.doesNotThrow(() => CheckoutQuoteRequestSchema.parse(validQuote));
    });

    test("rejects empty cart quote requests", () => {
      assert.throws(() =>
        CheckoutQuoteRequestSchema.parse({
          items: [],
          paymentMethod: "razorpay",
        })
      );
    });
  });

  describe("ProductCreateSchema - Integer Currency Rule", () => {
    test("accepts integer price in paise", () => {
      const validProduct = {
        title: "Sunset Serenade",
        description: "An acrylic painting depicting the vibrant dusk sky.",
        categoryId: "paintings",
        price: 350000, // 3,500.00 INR in paise
        stock: 1,
        status: "published" as const,
        images: [
          {
            url: "https://res.cloudinary.com/demo/image/upload/art.jpg",
            publicId: "demo/art",
            width: 1000,
            height: 1000,
            alt: "Sunset Serenade",
          },
        ],
        dimensions: { width: 40, height: 50, unit: "cm" as const },
        medium: "Acrylic on Canvas",
        framed: false,
      };
      const parsed = ProductCreateSchema.parse(validProduct);
      assert.equal(parsed.price, 350000);
      assert.equal(Number.isInteger(parsed.price), true);
    });

    test("rejects floating-point price to enforce strict integer paise constraint", () => {
      const invalidProduct = {
        title: "Sunset Serenade",
        description: "An acrylic painting depicting the vibrant dusk sky.",
        categoryId: "paintings",
        price: 3500.5, // INVALID: Float
        stock: 1,
        status: "published" as const,
        images: [
          {
            url: "https://res.cloudinary.com/demo/image/upload/art.jpg",
            publicId: "demo/art",
            width: 1000,
            height: 1000,
            alt: "Sunset Serenade",
          },
        ],
        dimensions: { width: 40, height: 50, unit: "cm" as const },
        medium: "Acrylic on Canvas",
        framed: false,
      };
      assert.throws(() => ProductCreateSchema.parse(invalidProduct));
    });
  });

  describe("CommissionCreateRequestSchema", () => {
    test("requires description of at least 10 chars and at least 1 reference image", () => {
      assert.throws(() =>
        CommissionCreateRequestSchema.parse({
          description: "Too short",
          referenceImages: [],
          size: "A4",
          medium: "Watercolor",
        })
      );
    });
  });
});
