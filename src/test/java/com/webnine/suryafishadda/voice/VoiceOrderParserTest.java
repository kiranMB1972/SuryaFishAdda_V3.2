package com.webnine.suryafishadda.voice;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Spoken orders in all 13 languages (Tulu and Konkani use the Kannada names) -> menu lines. */
class VoiceOrderParserTest {
    static VoiceOrderParser parser;

    @BeforeAll
    static void build() {
        List<VoiceOrderParser.MenuAlias> all = new ArrayList<>();
        for (MenuCatalog.Seed s : MenuCatalog.seeds()) all.addAll(MenuCatalog.aliasesOf(s.code(), s.names()));
        parser = new VoiceOrderParser(all);
    }

    @ParameterizedTest(name = "[{0}] {1}")
    @CsvSource(delimiter = ';', value = {
        "en;two fish fry and one prawn curry;FISH_FRY=2,PRAWN_CURRY=1",
        "en;Fish 65;FISH_65=1",
        "en;3 fish 65 please;FISH_65=3",
        "en;seer fish tawa fry;SEER_TAWA_FRY=1",
        "en;fish biryani 2;FISH_BIRYANI=2",
        "en;a fish curry, two fish fry and fish fry;FISH_CURRY=1,FISH_FRY=3",
        "kn;ಎರಡು ಮೀನು ಫ್ರೈ ಮತ್ತು ಒಂದು ಮೀನು ಸಾರು;FISH_FRY=2,FISH_CURRY=1",
        "kn;ಮೂರು ಬಂಗುಡೆ ಫ್ರೈ ಬೇಕು;MACKEREL_FRY=3",
        "kn;೨ ಮೀನು ಬಿರಿಯಾನಿ;FISH_BIRYANI=2",
        "ta;இரண்டு மீன் வறுவல் ஒரு இறால் குழம்பு;FISH_FRY=2,PRAWN_CURRY=1",
        "te;రెండు చేప బిర్యానీ మూడు రొయ్యల ఫ్రై;FISH_BIRYANI=2,PRAWN_FRY=3",
        "ml;രണ്ട് മീൻ കറി ഒരു ഞണ്ട് മസാല;FISH_CURRY=2,CRAB_MASALA=1",
        "ur;دو مچھلی بریانی اور ایک جھینگا فرائی;FISH_BIRYANI=2,PRAWN_FRY=1",
        "ar;اثنين سمك مقلي و واحد كاري السمك;FISH_FRY=2,FISH_CURRY=1",
        "ar;٣ برياني السمك;FISH_BIRYANI=3",
        "fa;دو بریانی ماهی و یک ماهی سرخ‌شده;FISH_BIRYANI=2,FISH_FRY=1",
        "fa;۴ میگو سرخ کرده;PRAWN_FRY=4",
        "es;dos pescado frito y un curry de gambas;FISH_FRY=2,PRAWN_CURRY=1",
        "es;tres pescado 65;FISH_65=3",
        "fr;deux poisson frit et un curry de crevettes;FISH_FRY=2,PRAWN_CURRY=1",
        "fr;un thazard à la plancha;SEER_TAWA_FRY=1",
        "hi;दो मछली फ्राई और एक झींगा करी;FISH_FRY=2,PRAWN_CURRY=1",
        "hi;तीन फिश 65;FISH_65=3",
        "sa;द्वे मछली फ्राई;FISH_FRY=2",
        "en;hello there;"
    })
    void parses(String lang, String text, String expected) {
        StringBuilder got = new StringBuilder();
        for (VoiceOrderParser.Line l : parser.parse(text, lang)) {
            if (got.length() > 0) got.append(',');
            got.append(l.code()).append('=').append(l.qty());
        }
        assertEquals(expected == null ? "" : expected, got.toString());
    }
}
