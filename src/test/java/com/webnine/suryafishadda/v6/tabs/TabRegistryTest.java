package com.webnine.suryafishadda.v6.tabs;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class TabRegistryTest {
    @Test void newestTabStaysOlderTabsYield() {
        var r = new TabRegistry();
        assertEquals("stay", r.beat("old", 1000, "PC", 10_000).get("action"));
        assertEquals("stay", r.beat("new", 2000, "PC", 10_500).get("action"));      // the fresh Run_All window
        assertEquals("yield", r.beat("old", 1000, "PC", 11_000).get("action"));     // Chrome / normal-Edge tab from before
        assertEquals("stay", r.beat("new", 2000, "PC", 11_200).get("action"));
    }
    @Test void stopReachesEveryBrowserAndIsCounted() {
        var r = new TabRegistry();
        r.beat("edge", 1, "PC", 1000); r.beat("chrome", 2, "PC", 1100);
        assertEquals(2, r.stop(1200));
        assertEquals("stopped", r.beat("edge", 1, "PC", 2000).get("action"));
        assertEquals("stopped", r.beat("chrome", 2, "PC", 2100).get("action"));
    }
    @Test void silentTabsAreForgotten() {
        var r = new TabRegistry();
        r.beat("a", 5, "PC", 0);
        assertEquals(0, r.live(TabRegistry.ALIVE_MS + 1));
        assertEquals(0, r.stop(TabRegistry.ALIVE_MS + 1));
    }
    @Test void onlyThisPcIsTracked() {
        assertTrue(TabRegistry.tracked("127.0.0.1", null));
        assertTrue(TabRegistry.tracked("0:0:0:0:0:0:0:1", ""));
        assertFalse(TabRegistry.tracked("192.168.1.20", null));          // a phone on the hotel Wi-Fi
        assertFalse(TabRegistry.tracked("127.0.0.1", "49.37.1.2"));      // forwarded by Kong / Render: someone else's phone
        assertFalse(TabRegistry.tracked(null, null));
    }
    @Test void blankIdIsHarmless() { assertEquals("stay", new TabRegistry().beat("", 1, null, 1).get("action")); }
}
