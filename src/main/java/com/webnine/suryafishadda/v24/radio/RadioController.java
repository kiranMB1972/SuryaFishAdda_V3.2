package com.webnine.suryafishadda.v24.radio;

import com.webnine.suryafishadda.service.AuthService;
import com.webnine.suryafishadda.web.AuthInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * V2.4 devotional radio endpoints.
 *   GET  /api/v24/radio?lang=kn                       - what the customer's radio plays (public, no login)
 *   GET  /api/admin/v24/radio                         - every language: links, search results, ticks (hotel admin)
 *   PUT  /api/admin/v24/radio/{lang}  {links, picked} - save the admin's links and ticked results
 *   POST /api/admin/v24/radio/{lang}/search           - search YouTube now ("Holy devotional songs in &lt;language&gt;")
 *   POST /api/admin/v24/radio/{lang}/live             - V2.4: look up live devotional stations now (Radio Browser, free)
 *   POST /api/v24/radio/played/{stationId}            - V2.4: the browser started a live station (counted once at the directory)
 */
@RestController
public class RadioController {
    public record SaveBody(String links, List<String> picked) {}

    private final RadioService radio;

    public RadioController(RadioService radio) { this.radio = radio; }

    @GetMapping("/api/v24/radio")
    public RadioService.Playing playing(@RequestParam(defaultValue = "en") String lang) { return radio.playing(lang); }

    @GetMapping("/api/admin/v24/radio")
    public Map<String, Object> all() { return radio.all(); }

    @PutMapping("/api/admin/v24/radio/{lang}")
    public RadioService.LangView save(@PathVariable String lang, @RequestBody SaveBody body, HttpServletRequest req) {
        return radio.save(lang, body == null ? "" : body.links(), body == null ? List.of() : body.picked(), user(req));
    }

    @PostMapping("/api/admin/v24/radio/{lang}/search")
    public RadioService.LangView search(@PathVariable String lang, HttpServletRequest req) { return radio.search(lang, user(req)); }

    @PostMapping("/api/admin/v24/radio/{lang}/live")
    public RadioService.LangView live(@PathVariable String lang, HttpServletRequest req) { return radio.findLive(lang, user(req)); }

    @PostMapping("/api/v24/radio/played/{stationId}")
    public Map<String, Boolean> played(@PathVariable String stationId) { radio.played(stationId); return Map.of("ok", true); }

    private static String user(HttpServletRequest req) {
        Object s = req.getAttribute(AuthInterceptor.SESSION);
        return s instanceof AuthService.Session ss ? ss.username() : "admin";
    }
}
