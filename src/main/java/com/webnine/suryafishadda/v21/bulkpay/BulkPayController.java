package com.webnine.suryafishadda.v21.bulkpay;

import com.webnine.suryafishadda.service.AuthService;
import com.webnine.suryafishadda.service.Dto;
import com.webnine.suryafishadda.web.AuthInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * V2.1 bulk orders + UPI check + payment results.
 * <pre>
 * Public (customers, no login)
 *   GET  /api/v21/upi                         UPI IDs for the QR codes, Rs 1 check state, bulk limits
 *   POST /api/v21/upi/test-claim              {mobile, ref}  "I have paid Rs 1" -> SMS to the hotel
 *   POST /api/v21/pay/{key}/failed            {reason}       Razorpay said the payment failed -> failure SMS
 * Admin (/api/admin/** needs the admin login - see AuthInterceptor)
 *   POST /api/admin/v21/upi/vpa               {mobile, vpa}  set / clear the exact UPI ID of a payee
 *   POST /api/admin/v21/upi/verified          {mobile, ok}   Rs 1 arrived (ok=true) / did not (ok=false)
 *   POST /api/admin/v21/pay/{date}/{token}/not-received     UPI claim was false -> failure SMS
 * </pre>
 */
@RestController
public class BulkPayController {
    public record TestClaim(String mobile, String ref) {}
    public record Failed(String reason) {}
    public record VpaChange(String mobile, String vpa) {}
    public record Verified(String mobile, boolean ok) {}

    private final UpiCheckService upi;
    private final PaymentStatusService pay;

    public BulkPayController(UpiCheckService upi, PaymentStatusService pay) { this.upi = upi; this.pay = pay; }

    @GetMapping("/api/v21/upi")
    public Map<String, Object> status() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("upi", upi.status());
        m.put("bulkFrom", BulkRules.BULK_FROM);
        m.put("normalMax", BulkRules.NORMAL_MAX);
        m.put("maxQty", BulkRules.MAX_QTY);
        return m;
    }

    @PostMapping("/api/v21/upi/test-claim")
    public Map<String, Object> testClaim(@RequestBody(required = false) TestClaim r) {
        return upi.testClaim(r == null ? null : r.mobile(), r == null ? null : r.ref());
    }

    @PostMapping("/api/v21/pay/{key}/failed")
    public Map<String, Object> failed(@PathVariable String key, @RequestBody(required = false) Failed r) {
        pay.failed(key, r == null ? null : r.reason());
        return Map.of("told", true);
    }

    @PostMapping("/api/admin/v21/upi/vpa")
    public UpiCheckService.Status setVpa(@RequestBody VpaChange r, HttpServletRequest req) {
        return upi.setVpa(r.mobile(), r.vpa(), who(req));
    }

    @PostMapping("/api/admin/v21/upi/verified")
    public UpiCheckService.Status verified(@RequestBody Verified r, HttpServletRequest req) {
        return upi.markVerified(r.mobile(), r.ok(), who(req));
    }

    @PostMapping("/api/admin/v21/pay/{date}/{token}/not-received")
    public Dto.BookingView notReceived(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, @PathVariable int token,
                                       HttpServletRequest req) {
        return pay.notReceived(date, token, who(req));
    }

    private static String who(HttpServletRequest req) {
        Object s = req.getAttribute(AuthInterceptor.SESSION);
        return s instanceof AuthService.Session a ? a.username() : "admin";
    }
}
