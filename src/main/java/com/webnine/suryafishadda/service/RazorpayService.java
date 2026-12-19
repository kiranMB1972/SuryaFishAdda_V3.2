package com.webnine.suryafishadda.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.Booking;
import com.webnine.suryafishadda.domain.BookingStatus;
import com.webnine.suryafishadda.domain.PaymentMethod;
import com.webnine.suryafishadda.repo.BookingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * V1.1 payment service: Razorpay online payment for a booking (UPI, card, net banking, wallets).
 *  1. order()  - the server asks Razorpay for an order of the booking's exact amount (the browser never sets the amount);
 *  2. the customer pays in Razorpay's own checkout window;
 *  3. verify() - the server checks Razorpay's signature (HMAC-SHA256 with the secret) and only then marks the booking PAID.
 * Plain HTTPS with Spring's RestClient - no extra library. The key secret never leaves the server.
 */
@Service
public class RazorpayService implements com.webnine.suryafishadda.gateway.PaymentGateway {
    private static final Logger log = LoggerFactory.getLogger(RazorpayService.class);
    private final FishAddaProperties props;
    private final BookingRepository bookings;
    private final Events events;
    private final Clock clock;
    private final RestClient http;

    public RazorpayService(FishAddaProperties props, BookingRepository bookings, Events events, Clock clock) {
        this.props = props; this.bookings = bookings; this.events = events; this.clock = clock;
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(5000);
        f.setReadTimeout(8000);
        this.http = RestClient.builder().requestFactory(f).baseUrl("https://api.razorpay.com/v1").build();
    }

    @Override public String name() { return "Razorpay"; }
    @Override public boolean ready() { return props.razorpay() != null && props.razorpay().ready(); }
    @Override public boolean testMode() { return props.razorpay() != null && props.razorpay().testMode(); }

    private FishAddaProperties.Razorpay cfg() {
        FishAddaProperties.Razorpay c = props.razorpay();
        if (c == null || !c.ready()) throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "PAY_OFF", "Online payment is not set up yet");
        return c;
    }

    /** Creates (or re-uses) the Razorpay order for this booking and returns what the checkout window needs. */
    @Override
    @Transactional
    public Map<String, Object> order(String customerKey) {
        FishAddaProperties.Razorpay c = cfg();
        Booking b = payable(customerKey);
        long paise = b.getGrandTotal().multiply(BigDecimal.valueOf(100)).longValueExact();
        if (b.getRazorpayOrderId() == null) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("amount", paise);
            body.put("currency", "INR");
            body.put("receipt", "SFA-" + b.getBusinessDate() + "-T" + b.getTokenNo());
            body.put("notes", Map.of("token", String.valueOf(b.getTokenNo()), "date", b.getBusinessDate().toString()));
            try {
                JsonNode o = http.post().uri("/orders").header("Authorization", basic(c)).contentType(MediaType.APPLICATION_JSON)
                        .body(body).retrieve().body(JsonNode.class);
                String id = o == null ? null : o.path("id").asText(null);
                if (id == null) throw new IllegalStateException("no order id");
                b.setRazorpayOrderId(id);
                log.info("Razorpay order {} for token {} (Rs.{}){}", id, b.getTokenNo(), b.getGrandTotal(), c.testMode() ? " [TEST]" : "");
            } catch (Exception e) {
                log.warn("Razorpay order failed: {}", e.toString());
                throw new ApiException(HttpStatus.BAD_GATEWAY, "PAY_FAILED", "Online payment could not start - please try again or pay by UPI / cash");
            }
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("keyId", c.keyId());
        out.put("orderId", b.getRazorpayOrderId());
        out.put("amount", paise);
        out.put("currency", "INR");
        out.put("name", props.name());
        out.put("description", "Token " + b.getTokenNo() + " - " + BusinessRules.DAY.format(b.getBusinessDate()));
        out.put("contact", b.getPhone());
        out.put("testMode", c.testMode());
        return out;
    }

    /** Checks Razorpay's signature; a correct one marks the booking paid (no admin check needed). */
    @Override
    @Transactional
    public Dto.BookingView verify(String customerKey, String orderId, String paymentId, String signature) {
        FishAddaProperties.Razorpay c = cfg();
        Booking b = bookings.findByCustomerKey(customerKey).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
        if (b.isPaid()) return BookingService.view(b);
        if (orderId == null || !orderId.equals(b.getRazorpayOrderId()) || paymentId == null || signature == null
                || !signatureOk(orderId + "|" + paymentId, signature, c.keySecret())) {
            log.warn("Razorpay signature check FAILED for token {} (order {})", b.getTokenNo(), orderId);
            throw ApiException.bad("PAY_NOT_VERIFIED", "Payment could not be verified - nothing was marked paid");
        }
        b.setRazorpayPaymentId(paymentId.length() > 40 ? paymentId.substring(0, 40) : paymentId);
        b.setPaymentMethod(PaymentMethod.RAZORPAY);
        b.setPaid(true);
        b.setPaymentClaimed(false);
        b.setUpdatedAt(BusinessRules.stamp(clock));
        Dto.BookingView v = BookingService.view(b);
        events.publish("booking-paid", v, v.phone());
        log.info("Token {} PAID online via Razorpay ({}){}", b.getTokenNo(), paymentId, c.testMode() ? " [TEST]" : "");
        return v;
    }

    private Booking payable(String key) {
        Booking b = bookings.findByCustomerKey(key).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
        if (b.getStatus() == BookingStatus.CANCELLED) throw ApiException.bad("CANCELLED", "This order was cancelled");
        if (b.isPaid()) throw new ApiException(HttpStatus.CONFLICT, "ALREADY_PAID", "Already paid");
        return b;
    }

    static boolean signatureOk(String payload, String signature, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), signature.toLowerCase().getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }

    private static String basic(FishAddaProperties.Razorpay c) {
        return "Basic " + Base64.getEncoder().encodeToString((c.keyId() + ":" + c.keySecret()).getBytes(StandardCharsets.UTF_8));
    }
}
