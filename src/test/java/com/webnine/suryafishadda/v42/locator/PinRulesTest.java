package com.webnine.suryafishadda.v42.locator;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PinRulesTest {
    @Test void kollegalaIsFine() { assertNull(PinRules.check(12.15, 77.11)); }
    @Test void missingOrNanIsRefused() { assertNotNull(PinRules.check(null, 77.0)); assertNotNull(PinRules.check(12.0, null)); assertNotNull(PinRules.check(Double.NaN, 77.0)); }
    @Test void impossibleIsRefused() { assertEquals("Location is not valid", PinRules.check(91.0, 77.0)); assertEquals("Location is not valid", PinRules.check(12.0, 181.0)); }
    @Test void outsideIndiaIsRefused() { assertTrue(PinRules.check(51.5, -0.1).contains("outside India")); assertTrue(PinRules.check(0.0, 0.0).contains("outside India")); }
}
