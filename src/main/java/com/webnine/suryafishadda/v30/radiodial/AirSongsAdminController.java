package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.service.AuthService;
import com.webnine.suryafishadda.v24.radio.RadioRules;
import com.webnine.suryafishadda.web.AuthInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * V3.1 admin endpoints (hotel admin login) for the AIR state lists and the YouTube songs links.
 *   GET  /api/admin/v30/radio/air                   - every state with its stations text
 *   PUT  /api/admin/v30/radio/air/{state} {text}    - "Name | stream address" per line (empty = none)
 *   POST /api/admin/v30/radio/air/{state}/find      - looks the state's AIR stations up in the directory and returns them as text to review
 *   GET  /api/admin/v30/radio/songs                 - the YouTube links per language, and whether a free API key is set
 *   PUT  /api/admin/v30/radio/songs/{lang} {text}   - pasted YouTube links of the language
 *   GET/PUT /api/admin/v30/radio/learn[/{lang}]     - YouTube links for learning Spanish es, French fr, Russian ru, Mandarin zh, Japanese ja, Korean ko
 */
@RestController
public class AirSongsAdminController {
    public record Body(String text) {}
    private final AirSongsStore store;
    private final RadioDialService dial;

    public AirSongsAdminController(AirSongsStore store, RadioDialService dial) { this.store = store; this.dial = dial; }

    @GetMapping("/api/admin/v30/radio/air")
    public Map<String, Object> air() { return store.airView(); }

    @PutMapping("/api/admin/v30/radio/air/{state}")
    public Map<String, Object> saveAir(@PathVariable String state, @RequestBody Body body, HttpServletRequest req) { return store.saveAir(state, body == null ? "" : body.text(), user(req)); }

    @PostMapping("/api/admin/v30/radio/air/{state}/find")
    public Map<String, Object> find(@PathVariable String state) {
        String st = AirSongsRules.state(state);
        if (st == null) throw com.webnine.suryafishadda.service.ApiException.bad("BAD_STATE", "Unknown state: " + state);
        java.util.List<RadioRules.Item> found = dial.lookupAir(st);
        return Map.of("state", st, "count", found.size(), "text", AirSongsRules.storeAir(found));
    }

    @GetMapping("/api/admin/v30/radio/songs")
    public Map<String, Object> songs() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("keySet", store.keySet());
        m.put("texts", store.songsView());
        return m;
    }

    @PutMapping("/api/admin/v30/radio/songs/{lang}")
    public Map<String, Object> saveSongs(@PathVariable String lang, @RequestBody Body body, HttpServletRequest req) { return store.saveSongs(lang, body == null ? "" : body.text(), user(req)); }

    @GetMapping("/api/admin/v30/radio/learn")
    public Map<String, Object> learn() { return store.learnView(); }

    @PutMapping("/api/admin/v30/radio/learn/{lang}")
    public Map<String, Object> saveLearn(@PathVariable String lang, @RequestBody Body body, HttpServletRequest req) { return store.saveLearn(lang, body == null ? "" : body.text(), user(req)); }

    private static String user(HttpServletRequest req) {
        Object s = req.getAttribute(AuthInterceptor.SESSION);
        return s instanceof AuthService.Session ss ? ss.username() : "admin";
    }
}
