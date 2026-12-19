package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.v24.radio.RadioRules;
import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** V4.1.1 the saved last-good AIR list must survive the text round trip (it is stored with the admin-list format). */
class AirCacheRoundTripTest {
    private static final Logger log = LoggerFactory.getLogger(AirCacheRoundTripTest.class);

    @Test void savedListComesBackWithNamesAndAddresses() {
        List<RadioRules.Item> in = List.of(new RadioRules.Item("a1", "stream", "AIR Mysuru", "https://example.org/mysuru.mp3"),
                new RadioRules.Item("a2", "stream", "AIR Bengaluru", "https://example.org/blr.aac"));
        List<RadioRules.Item> out = AirSongsRules.parseAir(AirSongsRules.storeAir(in), "Karnataka");
        assertEquals(2, out.size());
        assertEquals("https://example.org/mysuru.mp3", out.get(0).url());
        log.info("air cache round trip ok: {} stations", out.size());
    }
}
