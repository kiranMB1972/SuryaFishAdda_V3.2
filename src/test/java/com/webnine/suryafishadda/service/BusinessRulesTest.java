package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.domain.*;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.*;

class BusinessRulesTest {
    final BusinessRules rules = new BusinessRules(LocalTime.of(6, 0), LocalTime.of(22, 0));
    final LocalDate d = LocalDate.of(2026, 12, 7);

    @Test void workingHoursAreSixAmToTenPm() {
        assertFalse(rules.isOpen(d.atTime(5, 59, 59)));
        assertTrue(rules.isOpen(d.atTime(6, 0)));
        assertTrue(rules.isOpen(d.atTime(21, 59, 59, 999_000_000)));
        assertFalse(rules.isOpen(d.atTime(22, 0)));
        assertEquals(d.plusDays(1).atTime(6, 0), rules.nextOpening(d.atTime(22, 30)));
        assertEquals(d.atTime(6, 0), rules.nextOpening(d.atTime(4, 0)));
    }

    @Test void stampIsDdMonYyyyWithMilliseconds() {
        assertEquals("07-Dec-2026 13:10:05:123", BusinessRules.format(d.atTime(13, 10, 5, 123_000_000)));
    }

    @Test void indianMobileNumbers() {
        assertEquals("+919845674576", BusinessRules.normaliseIndianMobile("98456 74576"));
        assertEquals("+919845674576", BusinessRules.normaliseIndianMobile("+91-9845674576"));
        assertEquals("+919845674576", BusinessRules.normaliseIndianMobile("09845674576"));
        assertNull(BusinessRules.normaliseIndianMobile("12345"));
        assertNull(BusinessRules.normaliseIndianMobile("5845674576"));
    }

    @Test void distance() {
        double m = BusinessRules.distanceMetres(12.1543, 77.1100, 12.1600, 77.1100);
        assertTrue(m > 600 && m < 660, "about 634 m, was " + m);
    }

    @Test void upiTestModeOffersOnlyTheTestNumber() {
        var partners = java.util.List.of(new com.webnine.suryafishadda.config.FishAddaProperties.Payee("Surya", "+919845674576", ""),
                new com.webnine.suryafishadda.config.FishAddaProperties.Payee("Pradeep", "+919986100110", ""));
        var test = new com.webnine.suryafishadda.config.FishAddaProperties.Payee("Test (WebNine)", "+918217740188", "");
        assertEquals(java.util.List.of(test), new com.webnine.suryafishadda.config.FishAddaProperties.Upi(partners, true, test).active());
        assertEquals(partners, new com.webnine.suryafishadda.config.FishAddaProperties.Upi(partners, false, test).active());
    }

    @Test void statusRules() {
        Booking online = new Booking(); online.setMode(OrderMode.ONLINE); online.setStatus(BookingStatus.READY);
        assertTrue(BookingService.allowed(online, BookingStatus.OUT_FOR_DELIVERY, Role.ADMIN));
        assertFalse(BookingService.allowed(online, BookingStatus.SERVED, Role.ADMIN));             // online food is delivered, not served
        assertFalse(BookingService.allowed(online, BookingStatus.READY, Role.ADMIN));              // no change
        Booking hotel = new Booking(); hotel.setMode(OrderMode.AT_HOTEL); hotel.setStatus(BookingStatus.CONFIRMED);
        assertTrue(BookingService.allowed(hotel, BookingStatus.PREPARING, Role.ADMIN));
        assertFalse(BookingService.allowed(hotel, BookingStatus.OUT_FOR_DELIVERY, Role.ADMIN));    // at-hotel food is not delivered
        assertTrue(BookingService.allowed(hotel, BookingStatus.CANCELLED, Role.ADMIN));
    }
}
