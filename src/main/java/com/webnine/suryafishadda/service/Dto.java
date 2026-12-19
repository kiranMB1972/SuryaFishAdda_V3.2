package com.webnine.suryafishadda.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Request / response shapes shared by services and controllers. */
public final class Dto {
    private Dto() {}

    public record OrderLine(String code, int qty) {}

    public record MenuView(String code, String name, String nameEn, Map<String, String> names,
                           BigDecimal price, BigDecimal cost, boolean available, int sortOrder) {}

    public record ItemView(String code, String nameEn, int qty, BigDecimal unitPrice, BigDecimal lineTotal) {}

    public record BookingView(int tokenNo, String bookedAt, String businessDate, String mode, String status,
                              String phone, String customerName, String lang, String addressText, String landmark,
                              Double lat, Double lng, String mapsLink, Double distanceKm,
                              List<ItemView> items, BigDecimal itemsTotal, BigDecimal deliveryCharge, BigDecimal grandTotal,
                              String paymentMethod, boolean paid, boolean paymentClaimed, String upiRef, String upiPayee,
                              String customerKey) {}

    public record PendingView(String id, String state, String addressText, String landmark, Double lat, Double lng,
                              String mapsLink, Double distanceKm, long deadlineEpochMs, long secondsLeft,
                              List<ItemView> items, BigDecimal itemsTotal, BigDecimal deliveryCharge, BigDecimal grandTotal,
                              Integer tokenNo) {}

    public record UpiPaid(String upiRef, String payee) {}

    /** Result of a customer order: BOOKED (at the hotel - token given now) or CONFIRM_ADDRESS (online - confirm first). */
    public record CustomerOrderResult(String kind, BookingView booking, PendingView pending) {}

    public record ParsedLine(String code, String name, int qty, BigDecimal unitPrice) {}

    public record Event(String type, Object data, String phone) {}
}
