# Bug Log

| Bug ID | Status | Severity | Description | Root Cause | Affected Files | Fix Applied | Verification |
|---|---|---|---|---|---|---|---|
| BUG-001 | Fixed 2026-12-19 | High | `GET /api/v1/products?status=draft` (or `hidden`) returned unpublished artworks to anyone. | The public list used the caller's `status` value. | `server/src/services/productService.ts` | Public lists always use `published`. | Reproduced, then `npm test -w server` |
| BUG-002 | Fixed 2026-12-19 | Medium | Shop category chips hid artworks created in the admin form. | Shop sent the category slug; products store the category id. | `server/src/services/productService.ts` | The server resolves a slug to its id; ids still work. | Reproduced, then `npm test -w server` |
