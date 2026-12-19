package com.webnine.suryafishadda.v2.aquarium;

import com.webnine.suryafishadda.service.MenuService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** GET /api/v2/aquarium?lang=kn - the live aquarium: one creature per available menu dish, named in the customer's language. Public. */
@RestController
@RequestMapping("/api/v2/aquarium")
public class AquariumController {
    private final MenuService menu;

    public AquariumController(MenuService menu) { this.menu = menu; }

    @GetMapping
    public CreatureFactory.Scene scene(@RequestParam(defaultValue = "en") String lang) {
        return CreatureFactory.scene(menu.list(lang, true).stream()
                .map(m -> new CreatureFactory.Dish(m.code(), m.name(), m.nameEn(), m.price())).toList(), lang);
    }
}
