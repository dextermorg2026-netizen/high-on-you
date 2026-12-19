import { test } from "node:test";
import assert from "node:assert/strict";
import { missingProductionSettings } from "../src/lib/startupCheck";

test("a live server lists its missing settings", () => {
  const missing = missingProductionSettings({ NODE_ENV: "production", CLIENT_ORIGIN: "https://shop.example", FIREBASE_PRIVATE_KEY: " " });
  assert.ok(missing.includes("FIREBASE_PRIVATE_KEY"));
  assert.ok(missing.includes("RAZORPAY_KEY_SECRET"));
  assert.ok(!missing.includes("CLIENT_ORIGIN"));
});

test("development can start without any settings", () => {
  assert.deepEqual(missingProductionSettings({ NODE_ENV: "development" }), []);
});
