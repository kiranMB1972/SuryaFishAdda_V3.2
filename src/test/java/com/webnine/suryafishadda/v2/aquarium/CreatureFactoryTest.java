package com.webnine.suryafishadda.v2.aquarium;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Aquarium microservice: every dish becomes one creature, always with the same look. */
class CreatureFactoryTest {
    private static CreatureFactory.Dish d(String code, String en) { return new CreatureFactory.Dish(code, en + " (kn)", en, new BigDecimal("100")); }

    private static final List<CreatureFactory.Dish> MENU = List.of(d("FISH_FRY", "Fish Fry"), d("PRAWN_FRY", "Prawn Fry"), d("CRAB_MASALA", "Crab Masala"),
            d("SEER_TAWA_FRY", "Seer Tawa Fry"), d("MACKEREL_FRY", "Mackerel Fry"), d("FISH_65", "Fish 65"));

    @Test void oneCreaturePerDish() {
        var s = CreatureFactory.scene(MENU);
        assertEquals(MENU.size(), s.creatures().size());
        assertEquals("Fish Fry (kn)", s.creatures().get(0).name());
    }

    @Test void shapesFollowTheDish() {
        var c = CreatureFactory.scene(MENU).creatures();
        assertEquals("ROUND", c.get(0).shape());
        assertEquals("PRAWN", c.get(1).shape());
        assertEquals("CRAB", c.get(2).shape());
        assertEquals("LONG", c.get(3).shape());
        assertEquals("STRIPED", c.get(4).shape());
    }

    @Test void crabsWalkOnTheSandOthersSwimHigher() {
        var c = CreatureFactory.scene(MENU).creatures();
        assertEquals(1.0, c.get(2).band());
        assertTrue(c.get(0).band() < 0.9);
    }

    @Test void theLookIsStableAndWithinLimits() {
        var a = CreatureFactory.scene(MENU).creatures();
        var b = CreatureFactory.scene(MENU).creatures();
        assertEquals(a, b);
        for (var x : a) {
            assertTrue(x.scale() >= 0.8 && x.scale() <= 1.4, x.code());
            assertTrue(x.speed() >= 0.6 && x.speed() <= 1.4, x.code());
            assertTrue(x.hue() >= 0 && x.hue() < 360, x.code());
        }
    }

    @Test void differentDishesDoNotAllLookTheSame() {
        var hues = CreatureFactory.scene(MENU).creatures().stream().map(CreatureFactory.Creature::hue).distinct().count();
        assertTrue(hues >= 4);
    }

    @Test void emptyMenuStillGivesALivelyEmptyTank() {
        var s = CreatureFactory.scene(List.of());
        assertTrue(s.creatures().isEmpty());
        assertTrue(s.decorFish() > 0 && s.bubbles() > 0 && s.weeds() > 0);
    }

    // ---- V2.2: the two show fish ----
    @Test void salmonAndBangdaSwimForLooksOnlyWithNoPrice() {
        var show = CreatureFactory.scene(MENU, "en").showpieces();
        assertEquals(2, show.size());
        assertEquals("SALMON", show.get(0).shape());
        assertEquals("BANGDA", show.get(1).shape());
        show.forEach(x -> assertNull(x.price(), x.code() + " must have no price tag"));
        assertTrue(CreatureFactory.scene(MENU).creatures().stream().noneMatch(x -> x.code().startsWith("SHOW_")), "show fish are not menu dishes");
    }

    @Test void showFishNamesFollowTheLanguageAndFallBackToEnglish() {
        assertEquals("Salmón", CreatureFactory.showpieces("es").get(0).name());
        assertEquals("Saumon", CreatureFactory.showpieces("fr").get(0).name());
        assertEquals("ಬಂಗುಡೆ", CreatureFactory.showpieces("kn").get(1).name());
        assertEquals("Salmon", CreatureFactory.showpieces("xx").get(0).name());
        assertEquals("Salmon", CreatureFactory.showpieces(null).get(0).name());
    }
}
