package com.webnine.suryafishadda.v21.bulkpay;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.Booking;
import com.webnine.suryafishadda.domain.BookingStatus;
import com.webnine.suryafishadda.repo.BookingRepository;
import com.webnine.suryafishadda.service.*;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;

/**
 * V2.1 payment results: success / failure SMS for every payment, and the bulk-order "pay first" SMS.
 * <ul>
 *   <li>{@code booking-paid} (Razorpay verified) and {@code payment-confirmed} (admin marked paid) -> success SMS.</li>
 *   <li>{@code payment-failed} (Razorpay said failed, or the admin says the UPI money did not arrive) -> failure SMS.</li>
 *   <li>{@code booking-created} for a BULK order -> "please pay by UPI now" SMS.</li>
 * </ul>
 * SMS go to the customer's mobile and to the hotel alert number (fishadda.sms.alert-to; the developer's number in testing).
 * Called from the existing Camel notify route through one hook line in NotificationService.
 */
@Service
public class PaymentStatusService {
    private final SmsService sms;
    private final FishAddaProperties props;
    private final BookingRepository bookings;
    private final Events events;
    private final Clock clock;

    public PaymentStatusService(SmsService sms, FishAddaProperties props, BookingRepository bookings, Events events, Clock clock) {
        this.sms = sms; this.props = props; this.bookings = bookings; this.events = events; this.clock = clock;
    }

    /** True when the booking is a bulk order (more than 10 plates). */
    public static boolean isBulk(Dto.BookingView b) {
        return b != null && b.items() != null && BulkRules.isBulk(BulkRules.totalQty(b.items().stream().map(Dto.ItemView::qty).toList()));
    }

    /** From the Camel notify route (NotificationService hook). Never throws. */
    public void onEvent(Dto.Event ev) {
        try {
            if (ev == null || !(ev.data() instanceof Dto.BookingView b)) return;
            String hotel = props.name();
            switch (ev.type()) {
                case "booking-created" -> {
                    if (isBulk(b)) {
                        int plates = BulkRules.totalQty(b.items().stream().map(Dto.ItemView::qty).toList());
                        ProcessLog.info(ProcessLog.JAVA, "bulk-order", "token " + b.tokenNo() + " " + plates + " plates Rs." + b.grandTotal() + " - waiting for payment");
                        send(b.phone(), PaymentSmsRules.bulkBooked(hotel, b.tokenNo(), plates, b.grandTotal()));
                        alert("BULK order token " + b.tokenNo() + ": " + plates + " plates, Rs." + b.grandTotal() + ". Cook only after payment.");
                    }
                }
                case "booking-paid", "payment-confirmed" -> {
                    String how = "booking-paid".equals(ev.type()) ? "online" : (b.paymentMethod() == null ? null : b.paymentMethod());
                    send(b.phone(), PaymentSmsRules.success(hotel, b.tokenNo(), b.grandTotal(), how));
                    if ("payment-confirmed".equals(ev.type())) alert("PAID: token " + b.tokenNo() + ", Rs." + b.grandTotal() + (isBulk(b) ? " (BULK - start cooking)" : ""));
                }
                case "payment-failed" -> {
                    String reason = b.upiRef();          // carries the reason for this event only (see failed / notReceived)
                    send(b.phone(), PaymentSmsRules.failure(hotel, b.tokenNo(), b.grandTotal(), reason));
                    alert("PAYMENT FAILED: token " + b.tokenNo() + ", Rs." + b.grandTotal() + (reason == null ? "" : " - " + reason));
                }
                default -> { }
            }
        } catch (RuntimeException e) {
            ProcessLog.warn(ProcessLog.JAVA, "payment-sms", "not sent: " + e.getMessage());
        }
    }

    /** Customer side: Razorpay reported a failed payment (or the customer gave up). */
    @Transactional(readOnly = true)
    public void failed(String customerKey, String reason) {
        Booking b = bookings.findByCustomerKey(customerKey).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
        if (b.isPaid()) return;
        ProcessLog.warn(ProcessLog.JAVA, "payment-failed", "token " + b.getTokenNo() + ": " + reason);
        publishFailed(b, reason == null ? "payment failed" : PaymentSmsRules.cut(reason, 60));
    }

    /** Admin: the customer said "I have paid" but the money is not in the bank. The claim is cleared; the customer is told. */
    @Transactional
    public Dto.BookingView notReceived(LocalDate day, int token, String by) {
        Booking b = bookings.findByBusinessDateAndTokenNo(day, token).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "No token " + token));
        if (b.isPaid()) throw ApiException.bad("ALREADY_PAID", "Token " + token + " is already marked paid");
        if (b.getStatus() == BookingStatus.CANCELLED) throw ApiException.bad("CANCELLED", "Token " + token + " is cancelled");
        b.setPaymentClaimed(false);
        b.setUpdatedAt(BusinessRules.stamp(clock));
        ProcessLog.warn(ProcessLog.JAVA, "upi-not-received", "token " + token + " marked not received by " + by);
        Dto.BookingView v = BookingService.view(b);
        events.publish("booking-status", v, v.phone());           // screens refresh
        publishFailed(b, "UPI money not received");
        return v;
    }

    private void publishFailed(Booking b, String reason) {
        Dto.BookingView v = BookingService.view(b);
        // the reason travels in the upiRef slot of this one event only (the booking itself is not changed)
        Dto.BookingView withReason = new Dto.BookingView(v.tokenNo(), v.bookedAt(), v.businessDate(), v.mode(), v.status(), v.phone(), v.customerName(), v.lang(),
                v.addressText(), v.landmark(), v.lat(), v.lng(), v.mapsLink(), v.distanceKm(), v.items(), v.itemsTotal(), v.deliveryCharge(), v.grandTotal(),
                v.paymentMethod(), v.paid(), v.paymentClaimed(), reason, v.upiPayee(), v.customerKey());
        events.publish("payment-failed", withReason, v.phone());
    }

    private void send(String phone, String text) {
        String to = BusinessRules.normaliseIndianMobile(phone);
        if (to != null) sms.send(to, text);
    }

    private void alert(String text) {
        String to = props.sms() == null ? null : BusinessRules.normaliseIndianMobile(props.sms().alertTo());
        if (to != null) sms.send(to, text);
    }
}
