package com.webnine.suryafishadda.v4.mobileedge;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** V4 mobile-edge policy: modes, Edge on every device (V3.2 took phone Edge for "not Edge"), who sees the screen. */
class MobileEdgeRulesTest {
    static final String CHROME_ANDROID = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
    static final String EDGE_ANDROID = CHROME_ANDROID + " EdgA/131.0.0.0";
    static final String EDGE_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 EdgiOS/131.0 Mobile/15E148";
    static final String CHROME_PC = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
    static final String EDGE_PC = CHROME_PC + " Edg/131.0.0.0";

    @Test void modesAreCleanedAndUnknownMeansStrict() {
        assertEquals("strict", MobileEdgeRules.mode(null));
        assertEquals("strict", MobileEdgeRules.mode(""));
        assertEquals("strict", MobileEdgeRules.mode("always"));
        assertEquals("prefer", MobileEdgeRules.mode(" PREFER "));
        assertEquals("off", MobileEdgeRules.mode("off"));
    }

    @Test void edgeIsRecognisedOnEveryDevice() {
        assertTrue(MobileEdgeRules.isEdge(EDGE_ANDROID));
        assertTrue(MobileEdgeRules.isEdge(EDGE_IOS));
        assertTrue(MobileEdgeRules.isEdge(EDGE_PC));
        assertFalse(MobileEdgeRules.isEdge(CHROME_ANDROID));
        assertFalse(MobileEdgeRules.isEdge(null));
    }

    @Test void onlyPhonesOutsideEdgeAreGated() {
        assertTrue(MobileEdgeRules.gated(CHROME_ANDROID, "strict"));
        assertTrue(MobileEdgeRules.gated(CHROME_ANDROID, "prefer"));
        assertFalse(MobileEdgeRules.gated(CHROME_ANDROID, "off"));
        assertFalse(MobileEdgeRules.gated(EDGE_ANDROID, "strict"));
        assertFalse(MobileEdgeRules.gated(CHROME_PC, "strict"));
        assertFalse(MobileEdgeRules.gated(null, "strict"));
    }

    @Test void describesTheVisitor() {
        assertEquals("phone + Edge", MobileEdgeRules.describe(EDGE_ANDROID));
        assertEquals("phone + other browser", MobileEdgeRules.describe(CHROME_ANDROID));
        assertEquals("PC + Edge", MobileEdgeRules.describe(EDGE_PC));
        assertEquals("PC + other browser", MobileEdgeRules.describe(CHROME_PC));
    }
}
