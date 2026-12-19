package com.webnine.suryafishadda.v24.radio;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** V2.4 LIVE radio rules (Radio Browser directory). Each test says WHY. */
class LiveRadioRulesTest {
    static String st(String uuid, String name, String url, String codec, int lastOk, int hls, int votes) {
        return "{\"changeuuid\":\"x\",\"stationuuid\":\"" + uuid + "\",\"name\":\"" + name + "\",\"url\":\"" + url + "\",\"url_resolved\":\"" + url + "\",\"homepage\":\"\",\"favicon\":null,"
                + "\"tags\":\"devotional,bhakti\",\"language\":\"kannada\",\"codec\":\"" + codec + "\",\"bitrate\":128,\"hls\":" + hls + ",\"lastcheckok\":" + lastOk
                + ",\"votes\":" + votes + ",\"clickcount\":3,\"ssl_error\":0,\"geo_lat\":null,\"has_extended_info\":false}";
    }
    static final String A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", C = "33333333-3333-3333-3333-333333333333", D = "44444444-4444-4444-4444-444444444444";

    /** WHY: only stations old Edge can really play, that are online now; https first, then the most liked. */
    @Test void picksPlayableStations() {
        String json = "[" + st(A, "Bhakti FM", "http://a.example.org/live.mp3", "MP3", 1, 0, 900) + "," + st(B, "Suprabhatam Radio", "https://b.example.org/s", "AAC", 1, 0, 10) + ","
                + st(C, "Offline Radio", "https://c.example.org/x", "MP3", 0, 0, 5000) + "," + st(D, "HLS Radio", "https://d.example.org/x.m3u8", "AAC", 1, 1, 5000) + "]";
        List<RadioRules.Item> l = RadioRules.pickStations(List.of(json), 4);
        assertEquals(2, l.size());
        assertEquals(B, l.get(0).id());                                         // https first
        assertEquals("stream", l.get(0).kind()); assertTrue(l.get(0).title().contains("128 kbps")); assertEquals("https://b.example.org/s", l.get(0).url());
    }
    /** WHY: the same station listed twice (two queries) is played once. */
    @Test void oneStationOnce() {
        String one = "[" + st(A, "Bhakti FM", "https://a.example.org/live", "MP3", 1, 0, 1) + "]";
        assertEquals(1, RadioRules.pickStations(List.of(one, one), 4).size());
    }
    /** ABNORMAL: broken / empty / nested JSON never throws. */
    @Test void brokenDirectoryAnswers() {
        assertTrue(RadioRules.pickStations(List.of("not json", "", "[{\"stationuuid\":"), 4).isEmpty());
        assertTrue(RadioRules.pickStations(null, 4).isEmpty());
        String nested = "[{\"stationuuid\":\"" + A + "\",\"x\":{\"a\":[1,2,{\"b\":\"}\"}]},\"name\":\"N\",\"url_resolved\":\"https://a.example.org/l\",\"codec\":\"MP3\",\"lastcheckok\":1,\"hls\":0}]";
        assertEquals(1, RadioRules.pickStations(List.of(nested), 4).size());
    }
    /** WHY: every language has a search plan; Tulu / Konkani / Sanskrit fall back to their neighbours; Indian languages end with Indian devotional radio. */
    @Test void searchPlans() {
        for (String l : RadioRules.languages()) assertFalse(RadioRules.livePaths(l).isEmpty(), l);
        assertTrue(RadioRules.livePaths("tcy").stream().anyMatch(p -> p.contains("language=kannada")));
        assertTrue(RadioRules.livePaths("kn").get(RadioRules.livePaths("kn").size() - 1).contains("countrycode=IN"));
        assertTrue(RadioRules.livePaths("ar").get(0).contains("tag=quran"));
        assertTrue(RadioRules.livePaths("kn").stream().allMatch(p -> p.contains("hidebroken=true")));
    }
    /** SECURITY: a pasted station address must be a plain http(s) address - no script, no YouTube, no HLS, no spaces. */
    @Test void pastedStations() {
        assertEquals("stream", RadioRules.parseStream("https://stream.example.org/live.mp3").kind());
        assertNull(RadioRules.parseStream("javascript:alert(1)")); assertNull(RadioRules.parseStream("https://www.youtube.com/watch?v=dQw4w9WgXcQ"));
        assertNull(RadioRules.parseStream("https://x.example.org/a.m3u8")); assertNull(RadioRules.parseStream("https://x.example.org/a b")); assertNull(RadioRules.parseStream(null));
        List<RadioRules.Item> mixed = RadioRules.parseLinks("https://youtu.be/dQw4w9WgXcQ\nhttps://stream.example.org/live.mp3");
        assertEquals("video", mixed.get(0).kind()); assertEquals("stream", mixed.get(1).kind());
    }
    /** WHY: a station survives storing (its address is kept) and the play list puts live radio first. */
    @Test void storeAndOrder() {
        RadioRules.Item s = new RadioRules.Item(A, "stream", "Bhakti FM (128 kbps)", "https://a.example.org/live?x=1|2");
        List<RadioRules.Item> back = RadioRules.load(RadioRules.store(List.of(s)));
        assertEquals(1, back.size()); assertEquals("https://a.example.org/live?x=1|2", back.get(0).url());
        RadioRules.Item yt = new RadioRules.Item("aaaaaaaaaaa", "video", "");
        List<RadioRules.Item> all = RadioRules.fullList(List.of(yt), List.of(s), List.of(), List.of());
        assertEquals("stream", all.get(0).kind()); assertEquals("video", all.get(1).kind());
        assertTrue(RadioRules.stationId(A)); assertFalse(RadioRules.stationId("../../x")); assertFalse(RadioRules.stationId(null));
    }
}
