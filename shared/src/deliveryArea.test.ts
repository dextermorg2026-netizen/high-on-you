import test from "node:test";
import assert from "node:assert/strict";
import { deliversTo } from "./deliveryArea";

test("delivers to Hyderabad PIN codes only", () => {
  assert.ok(deliversTo("500034"));
  assert.ok(deliversTo(" 500081 "));
  for (const pin of ["560001", "501218", "50003", "5000345", ""]) assert.ok(!deliversTo(pin), pin);
});
