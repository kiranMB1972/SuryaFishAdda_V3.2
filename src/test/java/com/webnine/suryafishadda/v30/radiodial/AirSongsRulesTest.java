package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.v24.radio.RadioRules;
import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** V3.1 AIR (state-wise) and YouTube songs rules. Each test says WHY. */
class AirSongsRulesTest {
    private static final Logger LOG = LoggerFactory.getLogger(AirSongsRulesTest.class);

    private static String st(int n, String name, String url, int votes) { return RadioDialRulesTest.st(RadioDialRulesTest.uuid(n), name, url, votes); }

    /** WHY (owner: "AIR - Mysore, Bangalore ... for Karnataka"): every AIR family name is recognised, other stations are dropped, every AIR station is kept (no brand rule). */
    @Test void airStationsOfKarnatakaAreKeptAndSorted() {
        String a = "[" + st(1, "AIR Mysuru", "https://a.example.org/1", 10) + "," + st(2, "AIR Bengaluru Rainbow", "https://a.example.org/2", 90) + ","
                + st(3, "All India Radio Dharwad", "https://a.example.org/3", 30) + "," + st(4, "Akashvani Mangaluru", "https://a.example.org/4", 20) + ","
                + st(5, "Air Guitar Radio", "https://a.example.org/5", 99) + "," + st(6, "Radio Mirchi", "https://a.example.org/6", 99) + "]";
        List<RadioRules.Item> l = AirSongsRules.pickAir(List.of(a), "Karnataka");
        LOG.info("AIR Karnataka: {}", l.stream().map(RadioRules.Item::title).toList());
        assertEquals(4, l.size());
        assertTrue(l.stream().allMatch(i -> i.title().startsWith("Karnataka · ")));
        assertTrue(l.get(0).title().contains("AIR Bengaluru"), "A to Z: " + l.get(0).title());
        assertTrue(AirSongsRules.isAir("Vividh Bharati Mumbai"));
        assertFalse(AirSongsRules.isAir("Air Guitar Radio"), "only the AIR family");
        assertFalse(AirSongsRules.isAir("Radio Mirchi"));
    }

    /** WHY: the admin pastes "Name | address" per line (a bare address also works); bad lines and repeats are skipped; the text fits one setting value. */
    @Test void adminTextBoxIsForgiving() {
        String t = "AIR Chennai | https://air.example.org/chennai\nhttps://air.example.org/madurai\nnot a link\nAIR Chennai again | https://air.example.org/chennai\nAIR Bad | ftp://x.example.org/a";
        List<RadioRules.Item> l = AirSongsRules.parseAir(t, "Tamil Nadu");
        assertEquals(2, l.size());
        assertEquals("Tamil Nadu · AIR Chennai", l.get(0).title());
        assertTrue(l.get(1).title().startsWith("Tamil Nadu · "));
        String stored = AirSongsRules.storeAir(l);
        assertTrue(stored.length() < 1000);
        assertEquals(l.stream().map(RadioRules.Item::url).toList(), AirSongsRules.parseAir(stored, "Tamil Nadu").stream().map(RadioRules.Item::url).toList(), "round trip");
        StringBuilder many = new StringBuilder();
        for (int i = 0; i < 40; i++) many.append("AIR Station ").append(i).append(" | https://air.example.org/s").append(i).append('\n');
        assertEquals(AirSongsRules.MAX_AIR, AirSongsRules.parseAir(many.toString(), "Kerala").size());
        assertTrue(AirSongsRules.storeAir(AirSongsRules.parseAir(many.toString(), "Kerala")).length() <= 990);
    }

    /** WHY: only real Indian states can be configured; Karnataka is the home state and comes first; keys are tidy. */
    @Test void statesAndKeys() {
        assertEquals("Karnataka", AirSongsRules.STATES.get(0));
        assertEquals("Tamil Nadu", AirSongsRules.state(" tamil nadu "));
        assertNull(AirSongsRules.state("Atlantis"));
        assertEquals("radio.air.tamil-nadu", AirSongsRules.key("Tamil Nadu"));
        assertEquals("air.karnataka", RadioDialRules.key("air", "kn", "Karnataka"));
        assertTrue(AirSongsRules.airPaths("Karnataka").stream().allMatch(p -> p.contains("countrycode=IN") && p.contains("state=Karnataka")));
    }

    /** WHY: the admin's stations come first, the directory's follow, the same address never twice. */
    @Test void adminFirstThenDirectory() {
        var admin = AirSongsRules.parseAir("AIR Mysuru Own | https://own.example.org/m", "Karnataka");
        var found = AirSongsRules.pickAir(List.of("[" + st(1, "AIR Mysuru", "https://own.example.org/m", 5) + "," + st(2, "AIR Hassan", "https://a.example.org/h", 5) + "]"), "Karnataka");
        var m = AirSongsRules.merge(admin, found);
        assertEquals(2, m.size());
        assertTrue(m.get(0).title().contains("Own"));
    }

    /** WHY (owner: free YouTube songs for the chosen language): the phrase asked of YouTube names the language. */
    @Test void songsPhrase() {
        assertEquals("Kannada songs", AirSongsRules.songsQuery("kn"));
        assertTrue(RadioRules.searchPath("ta", AirSongsRules.songsQuery("ta")).contains("Tamil+songs"));
        assertTrue(RadioRules.searchPath("ta").contains("devotional"), "the devotional search is unchanged");
    }

    /** WHY (owner saw "No songs ... yet" for AIR): many directory entries have no state, so AIR stations are also found by the CITY in their name (Mysuru -> Karnataka). */
    @Test void stateIsToldByTheCity() {
        String india = "[" + st(1, "AIR Mysuru", "https://a.example.org/1", 10) + "," + st(2, "All India Radio Chennai", "https://a.example.org/2", 90) + ","
                + st(3, "Akashvani Bengaluru Rainbow", "https://a.example.org/3", 30) + "," + st(4, "Air Guitar Radio", "https://a.example.org/4", 99) + "," + st(5, "Vividh Bharati", "https://a.example.org/5", 80) + "]";
        List<RadioRules.Item> k = AirSongsRules.pickAir(List.of(), List.of(india), "Karnataka");
        LOG.info("AIR Karnataka by city: {}", k.stream().map(RadioRules.Item::title).toList());
        assertEquals(2, k.size());
        assertTrue(k.stream().noneMatch(i -> i.title().contains("Chennai")));
        assertEquals(1, AirSongsRules.pickAir(List.of(), List.of(india), "Tamil Nadu").size());
        assertTrue(AirSongsRules.airPathsIndia().stream().noneMatch(p -> p.contains("state=")));
        assertFalse(AirSongsRules.isAir("Air Guitar Radio"));
        assertTrue(AirSongsRules.isAir("Air Bangalore Rainbow"), "any letter case");
    }

    /** WHY (owner: learning Russian, Mandarin, Japanese, Korean too): six teaching languages, in the bar's order, each with its own setting key. */
    @Test void learningLanguages() {
        assertEquals(List.of("es", "fr", "ru", "zh", "ja", "ko"), List.copyOf(AirSongsStore.LEARN.keySet()));
        assertEquals("Mandarin Chinese", AirSongsStore.LEARN.get("zh"));
        assertTrue(RadioRules.searchPath("ru", "Learn Russian for beginners lesson").contains("Learn+Russian"));
    }

    /** WHY (owner, Dec 11 2026: "AIR radio option is still not working"): AIR streams often have no codec in the directory, and AIR also goes by Rainbow / Kaamanbilu / Vividh Bharati. */
    @Test void airWithBlankCodecAndRainbowNamesIsKept() {
        String a = "[" + "{\"stationuuid\":\"00000000-0000-0000-0000-000000000001\",\"name\":\"AIR Bengaluru\",\"url_resolved\":\"https://air.example.org/blr.mp3\",\"codec\":\"\",\"bitrate\":64,\"lastcheckok\":1,\"votes\":5,\"countrycode\":\"IN\",\"state\":\"Karnataka\"},"
                + "{\"stationuuid\":\"00000000-0000-0000-0000-000000000002\",\"name\":\"Rainbow Kannada Kaamanbilu\",\"url_resolved\":\"https://air.example.org/rk\",\"codec\":\"UNKNOWN\",\"bitrate\":64,\"lastcheckok\":1,\"votes\":4,\"countrycode\":\"IN\",\"state\":\"Karnataka\"},"
                + "{\"stationuuid\":\"00000000-0000-0000-0000-000000000003\",\"name\":\"AIR HLS Mysuru\",\"url_resolved\":\"https://air.example.org/m.m3u8\",\"codec\":\"AAC\",\"bitrate\":64,\"lastcheckok\":1,\"votes\":3,\"countrycode\":\"IN\",\"state\":\"Karnataka\"}]";
        List<RadioRules.Item> l = AirSongsRules.pickAir(List.of(a), "Karnataka");
        assertEquals(3, l.size());                                                         // V4.1.4: HLS (.m3u8) AIR streams are kept - the page plays them with hls.js
        assertTrue(l.stream().anyMatch(i -> i.title().contains("Kaamanbilu")));
        assertTrue(l.stream().anyMatch(i -> i.url().contains("m3u8")));
    }

    @Test
    void metroOnlyKeepsTheMetroCitiesOfTheState() {
        List<RadioRules.Item> in = List.of(new RadioRules.Item("1", "stream", "Karnataka · AIR Mysuru", "https://a/1"), new RadioRules.Item("2", "stream", "Karnataka · AIR Dharwad", "https://a/2"),
                new RadioRules.Item("3", "stream", "Karnataka · Rainbow Bangalore (95 kbps)", "https://a/3"), new RadioRules.Item("4", "stream", "Karnataka · AIR Mangaluru", "https://a/4"));
        assertEquals(List.of("https://a/1", "https://a/3", "https://a/4"), AirSongsRules.metroOnly(in, "Karnataka").stream().map(RadioRules.Item::url).toList());
        assertTrue(AirSongsRules.hasMetros("Tamil Nadu"));
        assertFalse(AirSongsRules.hasMetros("Bihar"));
        assertTrue(AirSongsRules.metroPaths("Tamil Nadu").get(0).contains("name=chennai"));
    }

    @org.junit.jupiter.api.Test void v60_airChennaiIsAlwaysOffered() {
        org.junit.jupiter.api.Assertions.assertTrue(AirSongsRules.alwaysShown("Karnataka"));
        org.junit.jupiter.api.Assertions.assertTrue(AirSongsRules.alwaysShown("Tamil Nadu"));
        org.junit.jupiter.api.Assertions.assertTrue(AirSongsRules.hasMetros("Tamil Nadu"));            // looked up in the directory by "chennai"
        org.junit.jupiter.api.Assertions.assertTrue(AirSongsRules.inState("AIR FM Rainbow Chennai", "Tamil Nadu"));
        org.junit.jupiter.api.Assertions.assertFalse(AirSongsRules.alwaysShown("Bihar"));
        org.junit.jupiter.api.Assertions.assertFalse(AirSongsRules.alwaysShown(null));
    }
}
