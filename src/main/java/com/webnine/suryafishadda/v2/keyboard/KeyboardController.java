package com.webnine.suryafishadda.v2.keyboard;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** GET /api/v2/keyboard/{lang} - phonetic typing map + on-screen keys of a language. Public, static data, no database. */
@RestController
@RequestMapping("/api/v2/keyboard")
public class KeyboardController {
    @GetMapping("/{lang}")
    public KeyboardLayouts.Layout layout(@PathVariable String lang) { return KeyboardLayouts.forLang(lang); }
}
