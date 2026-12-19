package com.webnine.suryafishadda.v30.radiodial;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import static org.junit.jupiter.api.Assertions.*;

class StreamRulesTest {
    private static final Logger log = LoggerFactory.getLogger(StreamRulesTest.class);

    @Test void aWebPageIsNotAStream() {
        assertEquals("PAGE", StreamRules.verdict("text/html; charset=utf-8", "https://onlineradiofm.in/stations/air-bangalore"));
        assertEquals("PAGE", StreamRules.verdict("", "https://example.org/radio/air.html?x=1"));
        assertFalse(StreamRules.playable("PAGE"));
        log.info("web page rejected as a stream");
    }
    @Test void audioAndUnknownArePlayable() {
        assertEquals("AUDIO", StreamRules.verdict("audio/mpeg", "http://s.example:8000/live"));
        assertEquals("AUDIO", StreamRules.verdict("application/ogg", "http://s/x"));
        assertEquals("UNKNOWN", StreamRules.verdict("", "http://s.example:8000/live"));
        assertTrue(StreamRules.playable("UNKNOWN"));
    }
    @Test void playlistsAndHlsAreSkipped() {
        assertEquals("HLS", StreamRules.verdict("application/vnd.apple.mpegurl", "https://x/live.m3u8"));   // V4.1.4: HLS is played by hls.js
        assertTrue(StreamRules.playable("HLS"));
        assertEquals("PLAYLIST", StreamRules.verdict("", "https://x/a.pls"));
        assertEquals("PLAYLIST", StreamRules.verdict("audio/x-mpegurl", "https://x/a.m3u"));
        assertFalse(StreamRules.playable("PLAYLIST"));
    }
}
