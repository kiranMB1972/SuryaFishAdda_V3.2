package com.webnine.suryafishadda.v30.pronounce;

import com.webnine.suryafishadda.service.AuthService;
import com.webnine.suryafishadda.web.AuthInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * V3.0 pronunciation endpoints.
 *   GET /api/v30/pronounce                      - { lang: { word: say } } for the voices (public)
 *   GET /api/admin/v30/pronounce                - the editable text per language (hotel admin)
 *   PUT /api/admin/v30/pronounce/{lang} {text}  - save one language's lines (empty text = back to the defaults)
 */
@RestController
public class PronounceController {
    public record Body(String text) {}
    private final PronounceService svc;

    public PronounceController(PronounceService svc) { this.svc = svc; }

    @GetMapping("/api/v30/pronounce")
    public Map<String, Map<String, String>> all() { return svc.all(); }

    @GetMapping("/api/admin/v30/pronounce")
    public Map<String, String> texts() { return svc.texts(); }

    @PutMapping("/api/admin/v30/pronounce/{lang}")
    public Map<String, String> save(@PathVariable String lang, @RequestBody Body body, HttpServletRequest req) {
        Object s = req.getAttribute(AuthInterceptor.SESSION);
        return svc.save(lang, body == null ? "" : body.text(), s instanceof AuthService.Session ss ? ss.username() : "admin");
    }
}
