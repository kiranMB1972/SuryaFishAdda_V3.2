package com.webnine.suryafishadda.v2.keyboard;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** Keyboard microservice: the typing maps built from the shared Indic Unicode layout. */
class KeyboardLayoutsTest {
    @Test void kannadaLettersLandOnTheRightCodePoints() {
        var kn = KeyboardLayouts.forLang("kn");
        assertEquals("indic", kn.mode());
        assertEquals("ಕ", kn.consonants().get("k"));
        assertEquals("ಳ", kn.consonants().get("L"));
        assertEquals("ವ", kn.consonants().get("v"));
        assertEquals("್", kn.virama());
        assertEquals("ಾ", kn.vowels().get("aa")[1]);
        assertEquals("ಎ", kn.vowels().get("e")[0]);          // short e in the South
        assertEquals("ಏ", kn.vowels().get("E")[0]);          // long e
    }

    @Test void teluguMalayalamTamilDevanagariUseTheirOwnBlocks() {
        assertEquals("క", KeyboardLayouts.forLang("te").consonants().get("k"));
        assertEquals("ക", KeyboardLayouts.forLang("ml").consonants().get("k"));
        assertEquals("க", KeyboardLayouts.forLang("ta").consonants().get("k"));
        assertEquals("क", KeyboardLayouts.forLang("hi").consonants().get("k"));
        assertEquals("ഴ", KeyboardLayouts.forLang("ml").consonants().get("zh"));
        assertEquals("ழ", KeyboardLayouts.forLang("ta").consonants().get("zh"));
    }

    @Test void tamilHasNoAspiratesAndSMeansCha() {
        var ta = KeyboardLayouts.forLang("ta");
        assertEquals(ta.consonants().get("k"), ta.consonants().get("kh"));
        assertEquals(ta.consonants().get("b"), ta.consonants().get("p"));
        assertEquals("ச", ta.consonants().get("s"));
        assertEquals("ஷ", ta.consonants().get("sh"));
    }

    @Test void hindiEIsLongSouthernEIsShort() {
        assertEquals("ए", KeyboardLayouts.forLang("hi").vowels().get("e")[0]);
        assertFalse(KeyboardLayouts.forLang("hi").finalVirama());
        assertTrue(KeyboardLayouts.forLang("kn").finalVirama());
    }

    @Test void sanskritUsesDevanagariTuluAndKonkaniUseKannada() {
        assertEquals("devanagari", KeyboardLayouts.forLang("sa").script());
        assertEquals("kannada", KeyboardLayouts.forLang("tcy").script());
        assertEquals("kannada", KeyboardLayouts.forLang("kok").script());
    }

    @Test void conjunctKsh() {
        var kn = KeyboardLayouts.forLang("kn");
        assertEquals("ಕ್ಷ", kn.consonants().get("x"));
    }

    @Test void onScreenRowsHaveVowelsConsonantsAndSigns() {
        var kn = KeyboardLayouts.forLang("kn");
        assertTrue(kn.rows().size() >= 4);
        assertTrue(kn.rows().get(0).contains("ಅ"));
        assertTrue(kn.rows().get(kn.rows().size() - 1).contains("್"));
        kn.rows().forEach(r -> assertEquals(r.size(), r.stream().distinct().count()));
    }

    @Test void urduArabicPersianTypeLetterByLetterRightToLeft() {
        for (String l : new String[]{"ur", "ar", "fa"}) {
            var p = KeyboardLayouts.forLang(l);
            assertEquals("letters", p.mode(), l);
            assertTrue(p.rtl(), l);
            assertEquals("ش", p.consonants().get("sh"), l);
            assertFalse(p.rows().isEmpty(), l);
        }
        assertEquals("ٹ", KeyboardLayouts.forLang("ur").consonants().get("th"));
        assertEquals("ث", KeyboardLayouts.forLang("ar").consonants().get("th"));
    }

    @Test void englishSpanishFrenchStayOnTheEnglishKeys() {
        assertEquals("latin", KeyboardLayouts.forLang("en").mode());
        assertTrue(KeyboardLayouts.forLang("es").rows().get(0).contains("ñ"));
        assertTrue(KeyboardLayouts.forLang("fr").rows().get(0).contains("é"));
        assertTrue(KeyboardLayouts.forLang("en").rows().isEmpty());
    }

    @Test void unknownLanguageIsPlainEnglishTyping() { assertEquals("latin", KeyboardLayouts.forLang("zz").mode()); }
}
