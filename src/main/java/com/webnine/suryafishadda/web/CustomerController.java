package com.webnine.suryafishadda.web;

import com.webnine.suryafishadda.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Customers - no login, like any food app. The phone keeps the random keys of its own orders
 * (pending id / customer key) and uses them to follow, confirm and pay.
 */
@RestController
@RequestMapping("/api/customer")
public class CustomerController {
    public record ConfirmRequest(String addressText, String landmark) {}
    public record PinRequest(Double lat, Double lng, Double accuracyMetres) {}   // V4.2

    public record RazorpayResult(String razorpay_order_id, String razorpay_payment_id, String razorpay_signature) {}

    private final PendingOrderService pending;
    private final BookingService bookings;
    private final com.webnine.suryafishadda.gateway.PaymentGateway razorpay;   // V1.2: the PaymentGateway interface
    /** tiny per-address limiter for new orders (no login, so stop button-mashing / pranks): 12 orders per 10 minutes */
    private final Map<String, long[]> recent = new ConcurrentHashMap<>();

    public CustomerController(PendingOrderService pending, BookingService bookings, com.webnine.suryafishadda.gateway.PaymentGateway razorpay) {
        this.pending = pending; this.bookings = bookings; this.razorpay = razorpay;
    }

    /** Razorpay step 1: the server makes the order for the booking's exact amount. */
    @PostMapping("/bookings/{key}/razorpay/order")
    public Map<String, Object> razorpayOrder(@PathVariable String key) { return razorpay.order(key); }

    /** Razorpay step 2: the server checks the signature; only a correct one marks the booking paid. */
    @PostMapping("/bookings/{key}/razorpay/verify")
    public Dto.BookingView razorpayVerify(@PathVariable String key, @RequestBody RazorpayResult r) {
        return razorpay.verify(key, r.razorpay_order_id(), r.razorpay_payment_id(), r.razorpay_signature());
    }

    @PostMapping("/orders")
    public Dto.CustomerOrderResult place(@RequestBody PendingOrderService.OrderRequest r, HttpServletRequest req) {
        limit(req.getRemoteAddr());
        return pending.place(r);
    }

    @GetMapping("/orders/{id}")
    public Dto.PendingView get(@PathVariable String id) { return pending.get(id); }

    @PostMapping("/orders/{id}/confirm")
    public Dto.BookingView confirm(@PathVariable String id, @RequestBody(required = false) ConfirmRequest r) {
        return pending.confirm(id, r == null ? null : r.addressText(), r == null ? null : r.landmark());
    }

    /** V4.2: the customer moved the pin on the confirm map. */
    @PostMapping("/orders/{id}/pin")
    public Dto.PendingView pin(@PathVariable String id, @RequestBody PinRequest r, HttpServletRequest req) {
        limit(req.getRemoteAddr() + "#pin", 40);
        return pending.movePin(id, r.lat(), r.lng(), r.accuracyMetres());
    }

    @PostMapping("/orders/{id}/reject")
    public Dto.PendingView reject(@PathVariable String id) { return pending.reject(id); }

    /** V6.0: "No, change it" / typing the address - the countdown waits (v6/addressedit). */
    @PostMapping("/orders/{id}/editing")
    public Dto.PendingView editing(@PathVariable String id, HttpServletRequest req) {
        limit(req.getRemoteAddr() + "#edit", 60);
        return pending.holdForEditing(id);
    }

    /** The phone's own orders: GET /api/customer/track?keys=k1,k2 */
    @GetMapping("/track")
    public List<Dto.BookingView> track(@RequestParam(defaultValue = "") String keys) {
        return bookings.forKeys(Arrays.stream(keys.split(",")).map(String::trim).filter(k -> k.length() == 36).toList());
    }

    /** "I have paid by UPI" (optional UPI reference). The admin verifies in the bank app and marks it paid. */
    @PostMapping("/bookings/{key}/upi-paid")
    public Dto.BookingView upiPaid(@PathVariable String key, @RequestBody(required = false) Dto.UpiPaid r) {
        return bookings.claimUpi(key, r == null ? null : r.upiRef(), r == null ? null : r.payee());
    }

    private void limit(String ip) { limit(ip, 12); }

    private void limit(String ip, int max) {
        long now = System.currentTimeMillis();
        long[] w = recent.compute(ip, (k, v) -> (v == null || now - v[0] > 600_000) ? new long[]{now, 0} : v);
        synchronized (w) {
            if (++w[1] > max) throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "BUSY", "Too many orders from this device - please wait a few minutes");
        }
        if (recent.size() > 5000) recent.entrySet().removeIf(e -> now - e.getValue()[0] > 600_000);
    }
}
