package com.webnine.suryafishadda;

import com.webnine.suryafishadda.domain.OrderMode;
import com.webnine.suryafishadda.domain.PaymentMethod;
import com.webnine.suryafishadda.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.*;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Whole-app tests on an in-memory database:
 *  - tokens 1..N with no duplicates and no gaps, even with many orders at the same moment (condition 3)
 *  - closed outside 06:00-22:00 (condition 2)
 *  - online order: confirm address in time -> token; no answer -> auto-cancelled; second tap -> refused (condition 5)
 *  - customer standing at the hotel -> booked at once (condition 4); delivery needs a mobile number
 *  - UPI "I have paid" is recorded, the admin still verifies
 */
@SpringBootTest(properties = {
        "fishadda.db.aiven-url=",
        "fishadda.db.offline-url=jdbc:h2:mem:fishtest;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "fishadda.eod.output-dir=target/test-reports",
        "logging.file.name=target/test.log"})
class OrderFlowTest {

    @TestConfiguration
    static class Clocks {
        @Bean @Primary MutableClock testClock() {
            return new MutableClock(LocalDateTime.of(2026, 12, 7, 12, 0).atZone(BusinessRules.INDIA).toInstant(), BusinessRules.INDIA);
        }
    }

    @Autowired MutableClock clock;
    @Autowired BookingService bookings;
    @Autowired PendingOrderService pending;
    @Autowired ReportService reports;
    @Autowired JdbcTemplate jdbc;

    static final double HOTEL_LAT = 12.1543, HOTEL_LNG = 77.1100;

    @BeforeEach
    void clean() {
        clock.set(LocalDateTime.of(2026, 12, 7, 12, 0));
        jdbc.update("delete from booking_item");
        jdbc.update("delete from booking");
        jdbc.update("delete from daily_counter");
        jdbc.update("delete from pending_order");
    }

    private BookingService.Draft counter(String code, int qty) {
        return new BookingService.Draft(OrderMode.AT_HOTEL, List.of(new Dto.OrderLine(code, qty)), null, null, "en",
                null, null, null, null, null, PaymentMethod.CASH, "counter1", false);
    }

    @Test
    void tokensStartAtOneAndNeverRepeatUnderLoad() throws Exception {
        int n = 40;
        ExecutorService pool = Executors.newFixedThreadPool(8);
        List<Future<Integer>> fs = new ArrayList<>();
        for (int i = 0; i < n; i++) fs.add(pool.submit(() -> bookings.create(counter("FISH_FRY", 1)).tokenNo()));
        Set<Integer> tokens = new TreeSet<>();
        for (Future<Integer> f : fs) tokens.add(f.get(30, TimeUnit.SECONDS));
        pool.shutdown();
        assertEquals(n, tokens.size(), "no duplicate tokens");
        assertEquals(1, ((TreeSet<Integer>) tokens).first());
        assertEquals(n, ((TreeSet<Integer>) tokens).last(), "no gaps");
    }

    @Test
    void tokensRestartAtOneNextDay() {
        assertEquals(1, bookings.create(counter("FISH_CURRY", 1)).tokenNo());
        assertEquals(2, bookings.create(counter("FISH_CURRY", 1)).tokenNo());
        clock.set(LocalDateTime.of(2026, 12, 8, 6, 0));
        Dto.BookingView v = bookings.create(counter("FISH_CURRY", 1));
        assertEquals(1, v.tokenNo());
        assertTrue(v.bookedAt().startsWith("08-Dec-2026 06:00:00:"), v.bookedAt());
    }

    @Test
    void closedBeforeSixAndFromTen() {
        clock.set(LocalDateTime.of(2026, 12, 7, 22, 0));
        ApiException e = assertThrows(ApiException.class, () -> bookings.create(counter("FISH_FRY", 1)));
        assertEquals("CLOSED", e.code());
        clock.set(LocalDateTime.of(2026, 12, 7, 5, 59));
        assertEquals("CLOSED", assertThrows(ApiException.class, () -> bookings.create(counter("FISH_FRY", 1))).code());
    }

    private PendingOrderService.OrderRequest away() {      // about 3 km from the hotel
        return new PendingOrderService.OrderRequest(List.of(new Dto.OrderLine("FISH_BIRYANI", 2)), "kn", "9845674576",
                HOTEL_LAT + 0.027, HOTEL_LNG, 20.0, "Near bus stand", null, "Ravi", null);
    }

    @Test
    void onlineOrderConfirmedInTimeGetsToken() {
        Dto.CustomerOrderResult r = pending.place(away());
        assertEquals("CONFIRM_ADDRESS", r.kind());
        assertTrue(r.pending().secondsLeft() > 0);
        Dto.BookingView v = pending.confirm(r.pending().id(), null, "Opp. temple");
        assertEquals(1, v.tokenNo());
        assertEquals("ONLINE", v.mode());
        assertNotNull(v.mapsLink());
        assertEquals("+919845674576", v.phone());
        // customer pays by UPI (no login: the customer key identifies the order); admin verifies later
        Dto.BookingView paid = bookings.claimUpi(v.customerKey(), "UTR 123456789012", "Surya");
        assertTrue(paid.paymentClaimed());
        assertFalse(paid.paid(), "only the admin marks it paid after checking the bank");
        assertEquals("UTR123456789012", paid.upiRef());
        assertEquals(1, bookings.forKeys(List.of(v.customerKey())).size());
        ApiException again = assertThrows(ApiException.class, () -> pending.confirm(r.pending().id(), null, null));
        assertEquals("ALREADY_CONFIRMED", again.code());
    }

    @Test
    void onlineOrderNotConfirmedIsAutoCancelled() {
        Dto.CustomerOrderResult r = pending.place(away());
        clock.advance(Duration.ofMinutes(5));
        pending.expireOverdue();
        assertEquals("CANCELLED_NO_RESPONSE", pending.get(r.pending().id()).state());
        ApiException e = assertThrows(ApiException.class, () -> pending.confirm(r.pending().id(), null, null));
        assertEquals("AUTO_CANCELLED", e.code());
        assertTrue(bookings.forDay(LocalDate.of(2026, 12, 7)).isEmpty(), "no token was used");
    }

    @Test
    void customerAtTheHotelIsBookedAtOnce() {
        Dto.CustomerOrderResult r = pending.place(new PendingOrderService.OrderRequest(
                List.of(new Dto.OrderLine("FISH_FRY", 1)), "ml", null, HOTEL_LAT + 0.0003, HOTEL_LNG, 10.0, null, null, null, null));
        assertEquals("BOOKED", r.kind());
        assertEquals("AT_HOTEL", r.booking().mode());
    }

    @Test
    void sameOrderTwiceWithinTenMinutesAsksFirst() {
        Dto.CustomerOrderResult first = pending.place(away());
        pending.confirm(first.pending().id(), null, null);
        ApiException e = assertThrows(ApiException.class, () -> pending.place(away()));
        assertEquals("REPEAT_ORDER", e.code());
        PendingOrderService.OrderRequest again = new PendingOrderService.OrderRequest(List.of(new Dto.OrderLine("FISH_BIRYANI", 2)), "kn", "9845674576",
                HOTEL_LAT + 0.027, HOTEL_LNG, 20.0, "Near bus stand", null, "Ravi", true);
        assertEquals("CONFIRM_ADDRESS", pending.place(again).kind(), "the customer confirmed the repeat");
    }

    @Test
    void deliveryNeedsAMobileNumber() {
        ApiException e = assertThrows(ApiException.class, () -> pending.place(new PendingOrderService.OrderRequest(
                List.of(new Dto.OrderLine("FISH_FRY", 1)), "en", null, HOTEL_LAT + 0.027, HOTEL_LNG, 10.0, null, null, null, null)));
        assertEquals("PHONE_NEEDED", e.code());
    }

    @Test
    void tooFarAwayIsRefused() {
        ApiException e = assertThrows(ApiException.class, () -> pending.place(new PendingOrderService.OrderRequest(
                List.of(new Dto.OrderLine("FISH_FRY", 1)), "en", "9845674576", HOTEL_LAT + 0.5, HOTEL_LNG, 10.0, null, null, null, null)));
        assertEquals("OUT_OF_AREA", e.code());
    }

    @Test
    void endOfDayProfit() {
        bookings.create(counter("FISH_FRY", 2));          // seed price 120, cost 60
        ReportService.Eod eod = reports.eod(LocalDate.of(2026, 12, 7));
        assertEquals(0, eod.totalSales().compareTo(new java.math.BigDecimal("240")));
        assertEquals(0, eod.grossProfit().compareTo(new java.math.BigDecimal("120")));
        assertEquals("PROFIT", eod.result());
        ReportService.RunResult run = reports.run(LocalDate.of(2026, 12, 7));
        assertTrue(run.files().contains("eod_report.html"));
    }
}
