package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.FishAddaProperties;
import org.springframework.stereotype.Service;

/**
 * SMS from the Camel "notify" route:
 *  - to the CUSTOMER for online orders (token confirmed, food on the way, cancelled, auto-cancelled);
 *  - to the HOTEL alert number (fishadda.sms.alert-to) for every new online order and every "I have paid by UPI".
 */
@Service
public class NotificationService {
    private final SmsService sms;
    private final FishAddaProperties props;
    private final com.webnine.suryafishadda.v21.bulkpay.PaymentStatusService payments;   // V2.1
    private final com.webnine.suryafishadda.v4.bill.BillService bills;                    // V4.0
    private final com.webnine.suryafishadda.v42.doorstep.DoorstepService doorstep;          // V4.2.2
    private final com.webnine.suryafishadda.v5.instantpay.InstantPayService instant;         // V5.0

    public NotificationService(SmsService sms, FishAddaProperties props, com.webnine.suryafishadda.v21.bulkpay.PaymentStatusService payments,
                               com.webnine.suryafishadda.v4.bill.BillService bills, com.webnine.suryafishadda.v42.doorstep.DoorstepService doorstep,
                               com.webnine.suryafishadda.v5.instantpay.InstantPayService instant) {
        this.sms = sms; this.props = props; this.payments = payments; this.bills = bills; this.doorstep = doorstep; this.instant = instant;
    }

    public void onEvent(Dto.Event ev) {
        payments.onEvent(ev);                                       // V2.1: payment success / failure + bulk "pay first" SMS
        bills.onEvent(ev);                                          // V4.0: bill link SMS after "paid"
        instant.onEvent(ev);                                        // V5.0: Rs 1 test - bank SMS match or owners' approve link
        doorstep.onEvent(ev);                                       // V4.2.2: door-step confirmation asked after "paid"
        alertHotel(ev);
        if (ev.phone() == null) return;
        if (ev.data() instanceof Dto.BookingView b && "ONLINE".equals(b.mode())) {
            switch (ev.type()) {
                case "booking-created" -> { if (!com.webnine.suryafishadda.v21.bulkpay.PaymentStatusService.isBulk(b)) sms.send(ev.phone(), props.name() + ": token " + b.tokenNo() + " confirmed. Total Rs." + b.grandTotal()
                        + " (cash on delivery). Thank you!"); }    // V2.1: a bulk order gets the "pay first" SMS instead
                case "booking-status" -> {
                    if ("OUT_FOR_DELIVERY".equals(b.status())) sms.send(ev.phone(), props.name() + ": token " + b.tokenNo() + " is on the way to you.");
                    if ("CANCELLED".equals(b.status())) sms.send(ev.phone(), props.name() + ": token " + b.tokenNo() + " was cancelled by the hotel.");
                }
                default -> { }
            }
        } else if ("pending-cancelled".equals(ev.type()) && ev.phone() != null) {
            sms.send(ev.phone(), props.name() + ": your online order was cancelled - delivery address not confirmed in time. Please book again.");
        }
    }

    private void alertHotel(Dto.Event ev) {
        String to = props.sms() == null ? null : BusinessRules.normaliseIndianMobile(props.sms().alertTo());
        if (to == null || !(ev.data() instanceof Dto.BookingView b)) return;
        if ("booking-created".equals(ev.type()) && "ONLINE".equals(b.mode()))
            sms.send(to, "New ONLINE order: token " + b.tokenNo() + ", Rs." + b.grandTotal() + ", " + b.phone()
                    + (b.mapsLink() != null ? " " + b.mapsLink() : ""));
        else if ("booking-paid".equals(ev.type()))
            sms.send(to, "PAID online (Razorpay): token " + b.tokenNo() + ", Rs." + b.grandTotal() + ".");
        else if ("upi-claimed".equals(ev.type()))
            sms.send(to, "UPI paid? Token " + b.tokenNo() + " says paid Rs." + b.grandTotal()
                    + (b.upiRef() != null ? " ref " + b.upiRef() : "") + ". Check the bank, then mark paid.");
    }
}
