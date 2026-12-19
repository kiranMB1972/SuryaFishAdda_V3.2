package com.webnine.suryafishadda.v2.narration;

import com.webnine.suryafishadda.service.Dto;
import com.webnine.suryafishadda.service.MenuService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** GET /api/v2/narration/menu?lang=kn[&prices=true] - the sentences the voice reads on the Order screen. Public (customers need no login). */
@RestController
@RequestMapping("/api/v2/narration")
public class NarrationController {
    private final MenuService menu;

    public NarrationController(MenuService menu) { this.menu = menu; }

    @GetMapping("/menu")
    public NarrationComposer.Script menu(@RequestParam(defaultValue = "en") String lang, @RequestParam(defaultValue = "true") boolean prices) {
        List<NarrationComposer.Dish> dishes = menu.list(lang, true).stream()
                .map((Dto.MenuView m) -> new NarrationComposer.Dish(m.code(), m.name(), m.price())).toList();
        return NarrationComposer.compose(lang, dishes, prices);
    }
}
