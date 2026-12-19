package com.webnine.suryafishadda.v41.dispatch;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.*;

class DispatchRulesTest {
    private static final Logger log = LoggerFactory.getLogger(DispatchRulesTest.class);

    @Test void backoffGrowsThenGivesUp() {
        assertEquals(Duration.ofSeconds(5), DispatchRules.waitAfter(1).orElseThrow());
        assertEquals(Duration.ofHours(1), DispatchRules.waitAfter(6).orElseThrow());
        assertTrue(DispatchRules.waitAfter(7).isEmpty());
        assertTrue(DispatchRules.waitAfter(0).isEmpty());
        log.info("backoff ok");
    }

    @Test void indianNumbersAreNormalised() {
        assertEquals("9986100110", DispatchRules.indianTen("+91 99861-00110").orElseThrow());
        assertEquals("9845674576", DispatchRules.indianTen("09845674576").orElseThrow());
        assertTrue(DispatchRules.indianTen("12345").isEmpty());
        assertEquals("919986100110", DispatchRules.international("+919986100110"));
        assertEquals("19846891886", DispatchRules.international("+1 984 689 1886"));
    }

    @Test void emailChannelOrderAndClip() {
        assertTrue(DispatchRules.looksLikeEmail("a@b.co")); assertFalse(DispatchRules.looksLikeEmail("a@b"));
        assertEquals(java.util.List.of("a", "b"), DispatchRules.order(" a, b ,a,, "));
        assertEquals(160, DispatchRules.clip("x".repeat(300)).length());
        assertEquals("hi", DispatchRules.clip(" hi "));
        assertTrue(DispatchRules.channelLooksDown(3));
        assertFalse(DispatchRules.channelLooksDown(2));
    }
}
