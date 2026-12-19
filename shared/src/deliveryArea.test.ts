import test from "node:test";
import assert from "node:assert/strict";
import { deliversTo } from "./deliveryArea";

test("delivers to PIN codes in and around Hyderabad only", () => {
  assert.ok(deliversTo("500034"));
  assert.ok(deliversTo(" 500081 "));
  assert.ok(deliversTo("501218"));
  assert.ok(deliversTo("502032"));
  for (const pin of ["560001", "503001", "50003", "5000345", ""]) assert.ok(!deliversTo(pin), pin);
});
