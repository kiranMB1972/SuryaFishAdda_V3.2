package com.webnine.suryafishadda.v4.retest;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class RetestRulesTest {
    private static final Logger log = LoggerFactory.getLogger(RetestRulesTest.class);

    @Test void rs1TestNeedsABillAboveRs1() {
        assertTrue(RetestRules.eligible(new BigDecimal("250.00")));
        assertFalse(RetestRules.eligible(new BigDecimal("1.00")));
        assertFalse(RetestRules.eligible(null));
        log.info("eligible rule ok");
    }

    @Test void netIsReducedOnlyAfterTheHotelConfirmed() {
        BigDecimal g = new BigDecimal("250");
        assertEquals(new BigDecimal("250.00"), RetestRules.net(g, "NONE"));
        assertEquals(new BigDecimal("250.00"), RetestRules.net(g, "CLAIMED"));
        assertEquals(new BigDecimal("249.00"), RetestRules.net(g, "confirmed"));
        assertEquals(new BigDecimal("1.00"), RetestRules.net(new BigDecimal("1"), "CONFIRMED"));
        log.info("net rule ok");
    }

    @Test void movesAreOneWayExceptHotelRejection() {
        assertTrue(RetestRules.canMove("NONE", "CLAIMED"));
        assertTrue(RetestRules.canMove("CLAIMED", "CONFIRMED"));
        assertTrue(RetestRules.canMove("CLAIMED", "NONE"));
        assertFalse(RetestRules.canMove("NONE", "CONFIRMED"));
        assertFalse(RetestRules.canMove("CONFIRMED", "NONE"));
        assertEquals("NONE", RetestRules.state("junk"));
    }

    @Test void referenceIsCleaned() {
        assertEquals("UPI12345", RetestRules.cleanRef(" UPI-12345 !"));
        assertEquals("", RetestRules.cleanRef(null));
        assertEquals(40, RetestRules.cleanRef("A".repeat(99)).length());
    }
}
