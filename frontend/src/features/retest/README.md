# retest (V4.0) - Rs 1 UPI test
Customer pays Rs 1 by the QR, taps "I paid Rs 1"; the hotel taps "Rs 1 received" in Hotel admin (Counter/Admin pages); the customer's screen then shows Bill - Rs 1 = Net and the QR is for the net amount only.
Back end: `v4/retest` (RetestRules, Retest table `booking_retest`, RetestService, RetestController). Tests: `RetestRulesTest` + `retest.test.mjs`.


V7.3 (owner): there is no "I paid Rs 1" button any more. Opening the test registers it (claim) for the hotel; the box says "Rs 1 Test payment (If done) will be deducted in your final bill"; the QR stays Rs 1.00 until the hotel confirms, then the bill shows -Rs 1.
