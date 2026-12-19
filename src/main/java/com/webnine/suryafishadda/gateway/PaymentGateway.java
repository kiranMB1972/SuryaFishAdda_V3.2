package com.webnine.suryafishadda.gateway;

import com.webnine.suryafishadda.service.Dto;

import java.util.Map;

/** V1.2 - an online payment gateway (Razorpay today; another one can be added beside it without touching the rest). */
public interface PaymentGateway {
    String name();
    boolean ready();
    boolean testMode();
    /** Starts a payment for the booking with this customer key; returns what the gateway's checkout window needs. */
    Map<String, Object> order(String customerKey);
    /** Checks the gateway's proof of payment and marks the booking paid only when it is genuine. */
    Dto.BookingView verify(String customerKey, String orderId, String paymentId, String signature);
}
