package com.webnine.suryafishadda.v21.noticepolicy;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** The notice rules that stop zombie panels. */
class NoticePolicyTest {
    @Test void defaultsAreTheAgreedNumbers() {
        var s = NoticePolicy.defaults();
        assertEquals(6000, s.maxLifeMs().get("info").intValue());
        assertEquals(9000, s.maxLifeMs().get("warn").intValue());
        assertEquals(12000, s.maxLifeMs().get("error").intValue());
        assertEquals(30000, s.ceilingMs());
        assertEquals(1500, s.sameTextMs());
        assertEquals(4, s.maxShown());
    }

    @Test void badLivesAreClampedAndMissingKindsKeepTheirDefault() {
        var s = NoticePolicy.settings(List.of(new NoticePolicy.KindLife("info", 5), new NoticePolicy.KindLife("warn", 999999)), 30000, 1500, 4);
        assertEquals(1000, s.maxLifeMs().get("info").intValue());          // too short
        assertEquals(30000, s.maxLifeMs().get("warn").intValue());         // never above the ceiling
        assertEquals(12000, s.maxLifeMs().get("error").intValue());        // not given -> default
    }

    @Test void theLastValueOfARepeatedKindWins() {
        var s = NoticePolicy.settings(List.of(new NoticePolicy.KindLife("info", 2000), new NoticePolicy.KindLife("info", 3000)), 30000, 1500, 4);
        assertEquals(3000, s.maxLifeMs().get("info").intValue());
    }

    @Test void nullAndOddInputsDoNotBreakIt() {
        var s = NoticePolicy.settings(null, -1, -5, 99);
        assertEquals(5000, s.ceilingMs());
        assertEquals(0, s.sameTextMs());
        assertEquals(8, s.maxShown());
        assertEquals(5000, s.maxLifeMs().get("warn").intValue());          // 9000 default, held down to the 5 s ceiling
    }

    @Test void watchdogDropsOldNonStickyNoticesOnly() {
        var s = NoticePolicy.defaults();
        assertTrue(NoticePolicy.overdue(s, 30001, false));
        assertFalse(NoticePolicy.overdue(s, 29999, false));
        assertFalse(NoticePolicy.overdue(s, 999999, true));
    }

    @Test void onlyTheNewestPanelsStay() {
        var s = NoticePolicy.defaults();
        assertEquals(List.of(3, 4, 5, 6), NoticePolicy.keep(s, List.of(1, 2, 3, 4, 5, 6)));
        assertEquals(List.of(1, 2), NoticePolicy.keep(s, List.of(1, 2)));
    }
}
