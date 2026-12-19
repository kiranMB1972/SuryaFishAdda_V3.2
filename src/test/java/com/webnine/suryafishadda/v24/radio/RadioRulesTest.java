package com.webnine.suryafishadda.v24.radio;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** V2.4 devotional radio rules. Each test says WHY it exists. */
class RadioRulesTest {
    /** WHY: the owner's exact search words. */
    @Test void searchWordsAreTheOwnersWords() {
        assertEquals("Holy devotional songs in Kannada", RadioRules.query("kn"));
        assertEquals("Holy devotional songs in Tulu", RadioRules.query("tcy"));
        assertEquals("Holy devotional songs in English", RadioRules.query("zz"));
        assertEquals(16, RadioRules.languages().size());
    }
    /** WHY: admins paste links in every shape YouTube shows them. */
    @Test void everyYouTubeLinkShapeIsUnderstood() {
        assertEquals("dQw4w9WgXcQ", RadioRules.parseLink("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s").id());
        assertEquals("dQw4w9WgXcQ", RadioRules.parseLink("https://youtu.be/dQw4w9WgXcQ?si=abc").id());
        assertEquals("dQw4w9WgXcQ", RadioRules.parseLink("https://m.youtube.com/shorts/dQw4w9WgXcQ").id());
        assertEquals("dQw4w9WgXcQ", RadioRules.parseLink("dQw4w9WgXcQ").id());
        RadioRules.Item pl = RadioRules.parseLink("https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG");
        assertEquals("playlist", pl.kind());
        assertEquals("video", RadioRules.parseLink("https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG").kind());
    }
    /** SECURITY: only YouTube addresses - a look-alike host or a script is refused. */
    @Test void onlyYouTubeHosts() {
        assertNull(RadioRules.parseLink("https://evil.example/watch?v=dQw4w9WgXcQ"));
        assertNull(RadioRules.parseLink("https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ"));
        assertNull(RadioRules.parseLink("javascript:alert(1)"));
        assertNull(RadioRules.parseLink(null));
        assertNull(RadioRules.parseLink("   "));
    }
    /** ABNORMAL: messy text box - duplicates, junk lines, too many links. */
    @Test void messyTextBox() {
        List<RadioRules.Item> l = RadioRules.parseLinks("dQw4w9WgXcQ\n junk \n https://youtu.be/dQw4w9WgXcQ , https://youtu.be/aaaaaaaaaaa");
        assertEquals(2, l.size());
        StringBuilder many = new StringBuilder();
        for (int i = 0; i < 30; i++) many.append(String.format("https://youtu.be/abcdefghi%02d ", i));
        assertEquals(RadioRules.MAX_LINKS, RadioRules.parseLinks(many.toString()).size());
    }
    /** WHY: the stored text must fit one setting value (1000 chars) and come back the same. */
    @Test void storeAndLoadRoundTrip() {
        List<RadioRules.Item> in = List.of(new RadioRules.Item("dQw4w9WgXcQ", "video", "Sri Venkatesa | Suprabhatam\nMS"), new RadioRules.Item("PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG", "playlist", ""));
        String s = RadioRules.store(in);
        assertTrue(s.length() < 1000);
        List<RadioRules.Item> out = RadioRules.load(s);
        assertEquals(2, out.size()); assertEquals("dQw4w9WgXcQ", out.get(0).id()); assertFalse(out.get(0).title().contains("|"));
        assertTrue(RadioRules.load("garbage\nv:short|x").isEmpty());
    }
    /** WHY: a real-shaped search answer gives the videos in order; broken JSON never throws. */
    @Test void searchAnswerIsRead() {
        String json = "{\"items\":[{\"kind\":\"youtube#searchResult\",\"id\":{\"kind\":\"youtube#video\",\"videoId\":\"aaaaaaaaaaa\"},\"snippet\":{\"title\":\"Suprabhatam \\u0026 more &amp; \\\"live\\\"\"}},"
                + "{\"kind\":\"youtube#searchResult\",\"id\":{\"kind\":\"youtube#video\",\"videoId\":\"bbbbbbbbbbb\"},\"snippet\":{\"title\":\"Bhajan\"}}]}";
        List<RadioRules.Item> f = RadioRules.parseSearch(json);
        assertEquals(2, f.size()); assertEquals("Suprabhatam & more & \"live\"", f.get(0).title());
        assertTrue(RadioRules.parseSearch("{oops").isEmpty()); assertTrue(RadioRules.parseSearch(null).isEmpty());
    }
    /** WHY: admin links first; ticked results next; nothing chosen -> the search results play by themselves (auto-pick). */
    @Test void whatThePlayerPlays() {
        var a = new RadioRules.Item("aaaaaaaaaaa", "video", ""); var b = new RadioRules.Item("bbbbbbbbbbb", "video", ""); var c = new RadioRules.Item("ccccccccccc", "video", "");
        assertEquals(List.of(a, b, c), RadioRules.playlist(List.of(), List.of(a, b, c), List.of()));
        assertEquals(List.of(c, b), RadioRules.playlist(List.of(c), List.of(a, b), List.of("bbbbbbbbbbb")));
        assertEquals(List.of(c), RadioRules.playlist(List.of(c), List.of(a, b), List.of()));
        assertTrue(RadioRules.playlist(null, null, null).isEmpty());
    }
    /** QUOTA: one search a day per language. */
    @Test void onceADay() {
        assertTrue(RadioRules.searchDue(null, "10-Dec-2026")); assertTrue(RadioRules.searchDue("09-Dec-2026", "10-Dec-2026")); assertFalse(RadioRules.searchDue("10-Dec-2026", "10-Dec-2026"));
        assertTrue(RadioRules.searchPath("kn").contains("videoEmbeddable=true")); assertFalse(RadioRules.searchPath("kn").contains("key="));
    }
}
