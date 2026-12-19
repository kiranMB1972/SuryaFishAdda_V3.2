package com.webnine.suryafishadda.v6.gamelock;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class GameLockRulesTest {
    static final byte[] KEY = "0123456789abcdef0123456789abcdef".getBytes();

    @Test void onlyTheEngineFileIsLocked() {
        assertTrue(GameLockRules.isEngineAsset("/assets/sfa-play-C12uMJBw.js"));
        assertTrue(GameLockRules.isEngineAsset("/assets/sfa-play-legacy-C12uMJBw.js"));
        assertTrue(GameLockRules.isEngineAsset("/assets/engine3d-C12uMJBw.js"));
        assertTrue(GameLockRules.isEngineAsset("/assets/engine3d-legacy-Ab12.js"));
        assertFalse(GameLockRules.isEngineAsset("/assets/index-D4X1Jro8.js"));
        assertTrue(GameLockRules.isEngineAsset("/assets/sfa-play-kit/vehicle-truck-red.glb"));      // V7.0 game kit
        assertTrue(GameLockRules.isEngineAsset("/assets/sfa-play-kit/car_engine_loop.ogg"));
        assertFalse(GameLockRules.isEngineAsset("/assets/leaflet-a6kZMJSm.css"));
        assertFalse(GameLockRules.isEngineAsset(null));
    }
    @Test void aTicketWorksUntilItEnds() {
        String t = GameLockRules.sign(KEY, 10_000);
        assertTrue(GameLockRules.valid(KEY, t, 9_000));
        assertFalse(GameLockRules.valid(KEY, t, 10_001));
    }
    @Test void forgedOrForeignTicketsFail() {
        assertFalse(GameLockRules.valid(KEY, "10000.abc", 9_000));
        assertFalse(GameLockRules.valid("another-server-key-0123456789abc".getBytes(), GameLockRules.sign(KEY, 10_000), 9_000));
        assertFalse(GameLockRules.valid(KEY, "x.y", 1)); assertFalse(GameLockRules.valid(KEY, null, 1)); assertFalse(GameLockRules.valid(KEY, "nodot", 1));
        assertFalse(GameLockRules.valid(KEY, GameLockRules.sign(KEY, 99_999_999_999L), 1));     // a ticket "for ever" is refused
    }
    @Test void ticketOnlyForThisServersOwnPages() {
        assertTrue(GameLockRules.sameSite("localhost:8093", "http://localhost:8093", null));
        assertTrue(GameLockRules.sameSite("surya.onrender.com", null, "https://surya.onrender.com/#/order"));
        assertFalse(GameLockRules.sameSite("localhost:8093", "http://evil.example", null));
        assertFalse(GameLockRules.sameSite("localhost:8093", null, null));
    }

    @Test void v70_gamesOnlyOnTheHotelsOwnNetwork() {
        assertTrue(GameLockRules.localNetwork("127.0.0.1", null));                 // the hotel PC
        assertTrue(GameLockRules.localNetwork("192.168.1.23", null));              // a phone on the hotel Wi-Fi
        assertTrue(GameLockRules.localNetwork("10.0.0.5", "172.20.1.4"));          // through a local proxy (Kong)
        assertFalse(GameLockRules.localNetwork("10.0.0.5", "49.37.12.8"));         // Render: the customer's public address is forwarded
        assertFalse(GameLockRules.localNetwork("49.37.12.8", null));
        assertFalse(GameLockRules.localNetwork("172.32.0.1", null));               // 172.32 is public
        assertFalse(GameLockRules.localNetwork(null, null));
    }
}
