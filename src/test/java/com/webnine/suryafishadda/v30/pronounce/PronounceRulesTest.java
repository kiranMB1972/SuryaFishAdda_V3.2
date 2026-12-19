package com.webnine.suryafishadda.v30.pronounce;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** V3.0 pronunciation rules. Each test says WHY. */
class PronounceRulesTest {
    private static final Logger LOG = LoggerFactory.getLogger(PronounceRulesTest.class);

    /** Owner bug Dec 11 2026: English said "Kolegla". The English voice now gets the local sound-alike; the screen keeps the real name. */
    @Test void kollegalaSaidTheLocalWay() {
        Map<String, String> en = PronounceRules.parse(PronounceRules.defaults("en"));
        String said = PronounceRules.apply("Welcome to Surya Fish Adda, Kollegala.", en);
        assertEquals("Welcome to Surya Fish Adda, Kollay-gaala.", said);
        LOG.info("English voice says: {}", said);
    }

    /** WHY: longest word first ("Kollegala" is not cut into "Kollegal" + "a"); whole words only; any letter case. */
    @Test void wholeWordsLongestFirst() {
        Map<String, String> en = PronounceRules.parse(PronounceRules.defaults("en"));
        assertEquals("Kollay-gaala and Kollay-gaal", PronounceRules.apply("Kollegala and Kollegal", en));
        assertEquals("KOLLEGALAx stays", PronounceRules.apply("KOLLEGALAx stays", en));
        assertEquals("in Kollay-gaala!", PronounceRules.apply("in kollegala!", en));
    }

    /** WHY: every Latin-voice language has a rule for the town. */
    @Test void everyLatinLanguage() {
        for (String l : PronounceRules.LANGS) assertTrue(PronounceRules.parse(PronounceRules.defaults(l)).containsKey("Kollegala"), l);
        assertFalse(PronounceRules.known("kn"));
    }

    /** SECURITY / ABNORMAL: the admin's box cannot inject markup or endless text; bad lines are skipped; storing round-trips. */
    @Test void adminTextIsSafe() {
        Map<String, String> r = PronounceRules.parse("Kollegala = Kollay-gaala\n<script> = x\n= nothing\nnoequals\nKOLLEGALA = again\nMysuru = Mai-sooru");
        assertEquals(2, r.size()); assertEquals("Mai-sooru", r.get("Mysuru"));
        assertEquals(r, PronounceRules.parse(PronounceRules.store(r)));
        assertTrue(PronounceRules.parse(null).isEmpty());
        assertEquals("x", PronounceRules.apply("x", null));
        assertTrue(PronounceRules.store(PronounceRules.parse("a".repeat(5000) + " = b")).length() < 1000);
    }
}
