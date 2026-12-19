package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.v24.radio.RadioRules;
import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** V3.0 radio dial rules: more channels for every language + international voices. Each test says WHY. */
class RadioDialRulesTest {
    private static final Logger LOG = LoggerFactory.getLogger(RadioDialRulesTest.class);

    static String st(String uuid, String name, String url, int votes) {
        return "{\"stationuuid\":\"" + uuid + "\",\"name\":\"" + name + "\",\"url_resolved\":\"" + url + "\",\"codec\":\"MP3\",\"bitrate\":128,\"hls\":0,\"lastcheckok\":1,\"ssl_error\":0,\"votes\":" + votes + ",\"clickcount\":1}";
    }
    /** V3.1: a station name with its own brand (first word), as the new rule keeps one station per brand. */
    static String uuid(int i) { return String.format("%08d-1111-1111-1111-111111111111", i); }
    static String answer(String prefix, int n, int from) {
        StringBuilder b = new StringBuilder("[");
        for (int i = 0; i < n; i++) { if (i > 0) b.append(','); b.append(st(uuid(from + i), prefix + (char) ('a' + i) + " Radio", "https://s" + (from + i) + ".example.org/live", 100 - i)); }
        return b.append(']').toString();
    }

    /** WHY: every order language (and the intl ones) has an "all stations" search; Tulu / Konkani / Sanskrit add their neighbour so it is never empty. */
    @Test void allStationsForEveryLanguage() {
        for (String l : List.of("kn", "ta", "te", "ml", "hi", "sa", "tcy", "kok", "ur", "ar", "fa", "en", "es", "fr", "it", "pt")) {
            assertTrue(RadioDialRules.known(l), l);
            assertFalse(RadioDialRules.allPaths(l).isEmpty(), l);
            assertTrue(RadioDialRules.allPaths(l).stream().allMatch(p -> p.contains("hidebroken=true") && p.contains("order=votes")), l);
        }
        assertTrue(RadioDialRules.allPaths("kok").stream().anyMatch(p -> p.contains("language=kannada")));
        assertTrue(RadioDialRules.allPaths("sa").stream().anyMatch(p -> p.contains("language=hindi")));
        LOG.info("all-stations searches checked for 16 languages");
    }

    /** WHY (owner, Dec 11 2026: "don't include country radio channels who don't use English"): the international list asks for ENGLISH stations only. */
    @Test void worldIsEnglishOnly() {
        assertEquals(List.of("english"), List.copyOf(RadioDialRules.WORLD_LANGS.keySet()));
        assertEquals(1, RadioDialRules.worldPaths().size());
        assertTrue(RadioDialRules.worldPaths().values().stream().allMatch(p -> p.startsWith("/json/stations/search?language=english")));
    }

    /** WHY: a few English stations (not an endless list); answers in other languages are ignored even if they arrive. */
    @Test void worldListIsEnglishAndBounded() {
        Map<String, String> answers = new LinkedHashMap<>();
        answers.put("english", answer("BBC", 12, 0));
        answers.put("spanish", answer("Radio", 10, 100));
        List<RadioRules.Item> l = RadioDialRules.pickWorld(answers);
        assertEquals(RadioDialRules.WORLD_PER_LANG, l.size());
        assertTrue(l.get(0).title().startsWith("English · "));
        assertTrue(l.stream().noneMatch(i -> i.title().startsWith("Español")));
        assertTrue(l.stream().allMatch(i -> i.kind().equals("stream")));
        LOG.info("world list: {}", l.stream().map(RadioRules.Item::title).toList());
    }

    /** WHY: "all" gives many more channels than the V2.4 devotional four, but never an endless list. */
    @Test void allListSize() {
        assertEquals(RadioDialRules.MAX_ALL, RadioDialRules.pickAll(List.of(answer("Kannada", 40, 200))).size());
        assertTrue(RadioDialRules.MAX_ALL > RadioRules.MAX_LIVE);
    }

    /** ABNORMAL: broken / missing directory answers never throw. */
    @Test void brokenAnswers() {
        assertTrue(RadioDialRules.pickWorld(null).isEmpty());
        assertTrue(RadioDialRules.pickWorld(Map.of("english", "not json")).isEmpty());
        assertTrue(RadioDialRules.pickAll(List.of("", "[{")).isEmpty());
    }

    /** WHY: devotional stays the V2.4 list; unknown groups / languages are refused; the world list is shared by everybody. */
    @Test void groupsAndKeys() {
        assertTrue(RadioDialRules.group("learn") && RadioDialRules.group("dev") && RadioDialRules.group("all") && RadioDialRules.group("world") && RadioDialRules.group("air") && RadioDialRules.group("songs"));
        assertFalse(RadioDialRules.group("x")); assertFalse(RadioDialRules.group(null)); assertFalse(RadioDialRules.known("zz"));
        assertEquals("world", RadioDialRules.key("world", "kn")); assertEquals("world", RadioDialRules.key("world", "ta"));
        assertEquals("all.kn", RadioDialRules.key("all", "kn"));
        assertTrue(RadioDialRules.fresh("11-Dec-2026", "11-Dec-2026")); assertFalse(RadioDialRules.fresh("10-Dec-2026", "11-Dec-2026")); assertFalse(RadioDialRules.fresh(null, "x"));
    }

    static String named(String uuid, String name, String url, String country, int votes) {
        return st(uuid, name, url, votes).replace("\"hls\":0", "\"hls\":0,\"countrycode\":\"" + country + "\"");
    }

    /** WHY (owner, Dec 11 2026: "multiple SomaFM ... keep any one best; do not repeat channels of the same beginning name / country"): one station per brand and country. */
    @Test void oneStationPerBrandAndCountry() {
        String a = "[" + named(uuid(1), "SomaFM Groove Salad", "https://a.example.org/1", "US", 50) + "," + named(uuid(2), "SomaFM Lush", "https://a.example.org/2", "US", 90) + ","
                + named(uuid(3), "SomaFM Secret Agent", "https://a.example.org/3", "US", 10) + "," + named(uuid(4), "SomaFM Berlin", "https://a.example.org/4", "DE", 5) + ","
                + named(uuid(5), "Radio Mirchi", "https://a.example.org/5", "IN", 40) + "," + named(uuid(6), "Radio City", "https://a.example.org/6", "IN", 30) + "]";
        List<RadioRules.Item> l = RadioRules.pickStations(List.of(a), 20);
        assertEquals(2L, l.stream().filter(i -> i.title().startsWith("SomaFM")).count(), "SomaFM once for the US and once for Germany");
        assertTrue(l.stream().anyMatch(i -> i.title().startsWith("SomaFM Lush")), "the best-liked one is kept");
        assertTrue(l.stream().anyMatch(i -> i.title().startsWith("SomaFM Berlin")), "another country may keep its own");
        assertTrue(l.stream().anyMatch(i -> i.title().startsWith("Radio Mirchi")) && l.stream().anyMatch(i -> i.title().startsWith("Radio City")), "'Radio' alone is no brand");
        assertEquals("radio mirchi", RadioRules.brand("Radio Mirchi 98.3 FM"));
        assertEquals("somafm", RadioRules.brand("SomaFM - Groove Salad"));
        LOG.info("brand rule: {}", l.stream().map(RadioRules.Item::title).toList());
    }

    /** WHY (owner: "Radio Doicherbella: Voice of Germany" = Deutsche Welle): it is pinned first in the international list, labelled Voice of Germany. */
    @Test void deutscheWelleIsPinned() {
        Map<String, String> answers = new LinkedHashMap<>();
        answers.put("english", answer("BBC", 3, 0));
        answers.put("german", answer("Sender", 3, 100));
        String dw = "[" + st(uuid(900), "DW Deutsch", "https://dw.example.org/live", 70) + "]";
        List<RadioRules.Item> l = RadioDialRules.pickWorld(answers, dw);
        assertTrue(l.get(0).title().startsWith("Voice of Germany · DW"), l.get(0).title());
        assertTrue(RadioDialRules.featuredPath().contains("Deutsche%20Welle"));
        assertEquals((long) l.size(), l.stream().map(RadioRules.Item::url).distinct().count());
    }

    /** WHY: the same brand must not come twice in the international list either (SomaFM in English and in Spanish). */
    @Test void worldHasNoRepeatedBrand() {
        Map<String, String> answers = new LinkedHashMap<>();
        answers.put("english", "[" + st(uuid(1), "SomaFM Groove", "https://a.example.org/1", 90) + "]");
        answers.put("english", "[" + st(uuid(1), "SomaFM Groove", "https://a.example.org/1", 90) + "," + st(uuid(2), "SomaFM Lush", "https://a.example.org/2", 80) + "," + st(uuid(3), "Radio Uno", "https://a.example.org/3", 70) + "]");
        List<RadioRules.Item> l = RadioDialRules.pickWorld(answers);
        assertEquals(1L, l.stream().filter(i -> i.title().contains("SomaFM")).count());
        assertTrue(l.stream().anyMatch(i -> i.title().contains("Radio Uno")));
    }

    /** WHY (owner, Dec 11 2026: "remove all radio channels related to China, Japan, Korea, Pakistan, Afghanistan"): not as languages, not by country, not by station language. */
    @Test void blockedCountriesNeverAppear() {
        assertFalse(RadioDialRules.WORLD_LANGS.containsKey("japanese") || RadioDialRules.WORLD_LANGS.containsKey("chinese") || RadioDialRules.WORLD_LANGS.containsKey("korean"));
        String a = "[" + named(uuid(1), "Alpha Radio", "https://a.example.org/1", "PK", 90) + "," + named(uuid(2), "Bravo Radio", "https://a.example.org/2", "JP", 80) + ","
                + named(uuid(3), "Charlie Radio", "https://a.example.org/3", "CN", 70) + "," + named(uuid(4), "Delta Radio", "https://a.example.org/4", "KR", 60) + ","
                + named(uuid(5), "Echo Radio", "https://a.example.org/5", "AF", 50) + "," + named(uuid(6), "Foxtrot Radio", "https://a.example.org/6", "IN", 40) + ","
                + named(uuid(7), "Golf Radio", "https://a.example.org/7", "DE", 30) + ","
                + st(uuid(8), "Hotel Radio", "https://a.example.org/8", 20).replace("\"hls\":0", "\"hls\":0,\"language\":\"korean\"") + "]";
        List<RadioRules.Item> l = RadioRules.pickStations(List.of(a), 20);
        LOG.info("after the blocked-country rule: {}", l.stream().map(RadioRules.Item::title).toList());
        assertEquals(2, l.size());
        assertTrue(l.stream().anyMatch(i -> i.title().startsWith("Foxtrot")) && l.stream().anyMatch(i -> i.title().startsWith("Golf")));
    }

    /** WHY (owner: "include the English versions of non-English countries' radio"): one English-language station per country, titled "Country (English) . name"; no blocked country. */
    @Test void englishVersionsOfOtherCountries() {
        assertTrue(RadioDialRules.ENGLISH_VERSIONS.containsKey("DE") && RadioDialRules.ENGLISH_VERSIONS.containsKey("FR"));
        assertTrue(RadioDialRules.ENGLISH_VERSIONS.keySet().stream().noneMatch(RadioRules.BLOCKED_COUNTRIES::contains));
        assertTrue(RadioDialRules.englishPaths().values().stream().allMatch(p -> p.contains("language=english")));
        assertTrue(RadioDialRules.englishPaths().get("SPB").contains("state=Petersburg") && RadioDialRules.englishPaths().get("EUROPE").contains("tag=europe"), "St Petersburg and Europe");
        assertTrue(RadioDialRules.ENGLISH_VERSIONS.containsKey("RU") && RadioDialRules.ENGLISH_VERSIONS.containsKey("ES"), "Russia and Spain");
        Map<String, String> eng = new LinkedHashMap<>();
        eng.put("DE", "[" + st(uuid(1), "DW English", "https://a.example.org/1", 90) + "," + st(uuid(2), "Berlin English FM", "https://a.example.org/2", 50) + "]");
        eng.put("FR", "[" + st(uuid(3), "RFI English", "https://a.example.org/3", 80) + "]");
        List<RadioRules.Item> l = RadioDialRules.pickWorld(new LinkedHashMap<>(), null, eng);
        LOG.info("English versions: {}", l.stream().map(RadioRules.Item::title).toList());
        assertEquals(2, l.size());
        assertEquals("Germany (English) · DW English (128 kbps)", l.get(0).title());
        assertTrue(l.get(1).title().startsWith("France (English) · "));
    }
}
