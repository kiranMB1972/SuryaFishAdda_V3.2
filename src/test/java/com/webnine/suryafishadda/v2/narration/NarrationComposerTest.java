package com.webnine.suryafishadda.v2.narration;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Narration microservice: what the voice reads on the Order screen. */
class NarrationComposerTest {
    private static final List<NarrationComposer.Dish> DISHES = List.of(
            new NarrationComposer.Dish("FISH_FRY", "Fish Fry", new BigDecimal("120.00")),
            new NarrationComposer.Dish("FISH_CURRY", "Fish Curry", new BigDecimal("99.50")));

    @Test void everyDishIsReadWithItsPrice() {
        var s = NarrationComposer.compose("en", DISHES, true);
        assertEquals(2, s.items().size());
        assertEquals("Fish Fry, 120 rupees.", s.items().get(0).text());
        assertEquals("Fish Curry, 99.5 rupees.", s.items().get(1).text());
    }

    @Test void namesOnlyWhenPricesAreOff() {
        assertEquals("Fish Fry.", NarrationComposer.compose("en", DISHES, false).items().get(0).text());
    }

    @Test void introAndHowToOrderComeInTheChosenLanguage() {
        var kn = NarrationComposer.compose("kn", DISHES, true);
        assertTrue(kn.intro().contains("ಆರ್ಡರ್"));
        assertTrue(kn.items().get(0).text().contains("ರೂಪಾಯಿ"));
        assertNotEquals(NarrationComposer.compose("en", DISHES, true).outro(), kn.outro());
    }

    @Test void tuluAndKonkaniUseTheKannadaWords() {
        assertEquals(NarrationComposer.compose("kn", DISHES, true).intro(), NarrationComposer.compose("tcy", DISHES, true).intro());
        assertEquals(NarrationComposer.compose("kn", DISHES, true).intro(), NarrationComposer.compose("kok", DISHES, true).intro());
    }

    @Test void everyLanguageOfTheAppHasItsOwnIntro() {
        for (String l : List.of("kn", "ta", "te", "ml", "hi", "sa", "ur", "ar", "fa", "en", "es", "fr")) {
            var s = NarrationComposer.compose(l, DISHES, true);
            assertFalse(s.intro().isBlank(), l);
            assertTrue(s.items().get(0).text().length() > 8, l);
        }
    }

    @Test void unknownLanguageFallsBackToEnglishAndBlankDishesAreSkipped() {
        var s = NarrationComposer.compose("xx", List.of(new NarrationComposer.Dish("A", " ", BigDecimal.ONE), DISHES.get(0)), true);
        assertEquals(1, s.items().size());
        assertTrue(s.intro().startsWith("Welcome"));
    }

    @Test void emptyMenuStillGivesIntroAndOutro() {
        var s = NarrationComposer.compose("en", List.of(), true);
        assertTrue(s.items().isEmpty());
        assertFalse(s.outro().isBlank());
    }
}
