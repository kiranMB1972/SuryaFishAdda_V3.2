# bulk-pay

Bulk payment (V2.1). More than 10 plates = paid FIRST. Phase TEST: only Rs 1 is asked (QR + number, once for ever); the hotel confirms in Admin > UPI check. Phase PAY: the real bill is flashed with the full QR. The QR needs a UPI ID: admin-typed > secrets file > `<10 digits>@upi` guess (test payee only). Java side: `v21/bulkpay`. Tests: `logic.test.mjs`.
