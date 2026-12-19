package com.webnine.suryafishadda.v30.radiodial;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.concurrent.CompletableFuture;

/**
 * V3.0 radio dial endpoint (public, no login - like the V2.4 radio):
 *   GET /api/v30/radio/channels?lang=kn&amp;group=all     - every popular live station of the language
 *   GET /api/v30/radio/channels?lang=kn&amp;group=world   - international voices (16 world languages; Deutsche Welle pinned)
 *   GET /api/v30/radio/channels?lang=kn&amp;group=air&amp;state=Karnataka - All India Radio of one state (V3.1)
 *   GET /api/v30/radio/channels?lang=kn&amp;group=songs   - free YouTube songs of the language (V3.1)
 *   GET /api/v30/radio/channels?lang=kn&amp;group=learn&amp;state=ru - free YouTube lessons: es fr ru zh ja ko (V3.1)
 *   GET /api/v30/radio/air/states                         - states with AIR stations (V3.1)
 * Devotional stays on GET /api/v24/radio. The answer is asynchronous (the request thread is not held while the directory is asked).
 */
@RestController
public class RadioDialController {
    private final RadioDialService dial;
    private final AirSongsStore store;

    public RadioDialController(RadioDialService dial, AirSongsStore store) { this.dial = dial; this.store = store; }

    @GetMapping("/api/v30/radio/channels")
    public CompletableFuture<RadioDialService.Channels> channels(@RequestParam(defaultValue = "en") String lang, @RequestParam(defaultValue = "all") String group,
                                                                 @RequestParam(required = false) String state) {
        return dial.channels(lang, group, state);                                       // V3.1: state = the AIR state (Karnataka by default)
    }

    /** V3.1: the states of the AIR sub-option: Karnataka always, the others once the admin has added stations. */
    @GetMapping("/api/v30/radio/air/states")
    public java.util.List<String> airStates() { return store.airStates(); }
}
