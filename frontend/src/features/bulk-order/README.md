# bulk-order

Bulk order box (V2.1). A + past 10 plates of a dish does not add one more: a spoken notice is flashed and a small gift-like box pops in (confetti) with 11 typed. Enter confirms, Esc cancels. Limits (10 / 11 / 500) come from the Java service `v21/bulkpay/BulkRules` via GET /api/v21/upi. Spoken quantities above 10 use the same box (queue). Tests: `bulk.test.mjs`.
