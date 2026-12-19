package com.webnine.suryafishadda.v2.aquarium;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * V2.2 - abnormal input of the aquarium. The aquarium is decoration: whatever the menu looks like (empty, broken rows, database down),
 * the order screen must still load. Each test says why.
 */
class CreatureFactoryAbnormalTest {
    /** SHOW-STOPPER: database down -> the menu is null / empty. The aquarium must answer with an empty tank, not a 500 that blocks the page. */
    @Test void aNullOrEmptyMenuGivesAnEmptyTank() {
        assertTrue(CreatureFactory.scene(null, "en").creatures().isEmpty());
        assertTrue(CreatureFactory.scene(new ArrayList<>(), "en").creatures().isEmpty());
    }

    /** ABNORMAL: one broken row in the menu must not remove the others. */
    @Test void brokenRowsAreSkipped() {
        List<CreatureFactory.Dish> menu = Arrays.asList(null, new CreatureFactory.Dish(null, "x", "x", BigDecimal.ONE),
                new CreatureFactory.Dish("FISH_FRY", "Fish Fry", "Fish Fry", BigDecimal.TEN));
        assertEquals(1, CreatureFactory.scene(menu, "en").creatures().size());
    }

    /** ABNORMAL: a dish with no English name and no price (new dish, half filled) still gets a creature. */
    @Test void aDishWithoutNamesOrPriceStillSwims() {
        var c = CreatureFactory.scene(List.of(new CreatureFactory.Dish("NEW_DISH", null, null, null)), "en").creatures();
        assertEquals(1, c.size()); assertNotNull(c.get(0).shape());
    }

    /** ERROR: an unknown or null language never breaks the show fish; the English names are used. */
    @Test void unknownLanguageFallsBackToEnglishNames() {
        assertEquals("Salmon", CreatureFactory.showpieces("xx").get(0).nameEn());
        assertEquals(CreatureFactory.showpieces("en").get(0).name(), CreatureFactory.showpieces(null).get(0).name());
        assertEquals(CreatureFactory.showpieces("en").get(0).name(), CreatureFactory.showpieces("xx").get(0).name());
    }

    /** OWNER RULE: the show fish never carry a price tag, in any language. */
    @Test void showFishNeverHaveAPrice() {
        for (String l : new String[] {"en", "kn", "ta", "te", "ml", "hi", "ur", "ar", "fa", "es", "fr", null, "zz"})
            assertTrue(CreatureFactory.showpieces(l).stream().allMatch(c -> c.price() == null), String.valueOf(l));
    }

    /** ABNORMAL: the same dish list always gives the same look (no random drift between page loads - "no drifting behaviours between versions"). */
    @Test void sameMenuSameLookEveryTime() {
        var menu = List.of(new CreatureFactory.Dish("FISH_FRY", "a", "Fish Fry", BigDecimal.TEN));
        assertEquals(CreatureFactory.scene(menu, "en").creatures(), CreatureFactory.scene(menu, "en").creatures());
    }
}
