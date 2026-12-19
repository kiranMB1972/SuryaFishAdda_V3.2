package com.webnine.suryafishadda.v7.gamedirector;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class GameDirectorRulesTest {
    @Test void newPlayerGetsTheNormalRoad() { assertEquals(1.0, GameDirectorRules.fury(List.of())); assertEquals(1.0, GameDirectorRules.fury(null)); }
    @Test void beginnersGetMercyExpertsGetFury() {
        assertEquals(0.75, GameDirectorRules.fury(List.of(150, 200, 250)));
        assertEquals(1.5, GameDirectorRules.fury(List.of(1600, 2000, 1800)));
        assertEquals(1.25, GameDirectorRules.fury(List.of(100, 900, 1000, 1100)));          // only the last three count
    }
    @Test void aQuickCrashEasesItALittle() { assertEquals(1.15, GameDirectorRules.fury(List.of(1200, 1300, 1000, 100)) + 0.0, 0.11); }
    @Test void labels() {
        assertEquals("Warm", GameDirectorRules.label(0.75)); assertEquals("Hot", GameDirectorRules.label(1.0));
        assertEquals("Blazing", GameDirectorRules.label(1.25)); assertEquals("Inferno", GameDirectorRules.label(1.5));
    }
    @Test void junkInputIsIgnoredAndCapped() {
        assertEquals(List.of(120, 340, 900), GameDirectorRules.parse("120, 340,x,-5,900"));
        assertEquals(10, GameDirectorRules.parse("1,2,3,4,5,6,7,8,9,10,11,12").size());
        assertTrue(GameDirectorRules.parse(null).isEmpty());
        double f = GameDirectorRules.fury(List.of(99999999 / 100));
        assertTrue(f >= GameDirectorRules.MIN && f <= GameDirectorRules.MAX);
    }
}
