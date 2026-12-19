package com.webnine.suryafishadda.v6.gamelock;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Map;

/**
 * V6.0 game lock (see GameLockRules).
 *   POST /api/v6/games/ticket   (only from a page of this server) -> sets the HttpOnly game cookie for 30 minutes
 *   GET  /assets/engine3d-*.js  -> 403 without a valid ticket; never stored in the browser cache (no copy left behind)
 * Every page also gets "frame-ancestors 'self'": no other website can show Surya Fish Adda (or its games) inside its own page.
 */
@RestController
@Component
public class GameLock extends OncePerRequestFilter {
    private final byte[] key = new byte[32];
    private final boolean internet;       // V7.0: fishadda.games.internet=false (default) = games only on the hotel PC and its own Wi-Fi

    public GameLock(@org.springframework.beans.factory.annotation.Value("${fishadda.games.internet:false}") boolean internet) {
        new SecureRandom().nextBytes(key); this.internet = internet;
    }

    private boolean allowedHere(HttpServletRequest req) { return internet || GameLockRules.localNetwork(req.getRemoteAddr(), req.getHeader("X-Forwarded-For")); }

    /** V7.0: does this device see the Games button at all? */
    @org.springframework.web.bind.annotation.GetMapping("/api/v7/games/allowed")
    public Map<String, Object> allowed(HttpServletRequest req) { return Map.of("allowed", allowedHere(req)); }

    @PostMapping("/api/v6/games/ticket")
    public ResponseEntity<Map<String, Object>> ticket(HttpServletRequest req, HttpServletResponse res) {
        String host = req.getHeader("Host");
        if (!allowedHere(req)) {
            ProcessLog.info(ProcessLog.JAVA, "games.ticket", "refused: games are only on the hotel's own network (fishadda.games.internet=false)");
            return ResponseEntity.status(403).body(Map.of("error", "Games are only on the hotel's own network"));
        }
        if (!GameLockRules.sameSite(host, req.getHeader("Origin"), req.getHeader("Referer"))) {
            ProcessLog.warn(ProcessLog.JAVA, "games.ticket", "refused: request did not come from a Surya Fish Adda page");
            return ResponseEntity.status(403).body(Map.of("error", "Games open only inside Surya Fish Adda"));
        }
        long exp = System.currentTimeMillis() + GameLockRules.TICKET_MS;
        res.addHeader("Set-Cookie", GameLockRules.COOKIE + "=" + GameLockRules.sign(key, exp)
                + "; Path=/assets; Max-Age=" + (GameLockRules.TICKET_MS / 1000) + "; HttpOnly; SameSite=Strict" + (req.isSecure() || "https".equalsIgnoreCase(req.getHeader("X-Forwarded-Proto")) ? "; Secure" : ""));
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        res.setHeader("Content-Security-Policy", "frame-ancestors 'self'");
        res.setHeader("X-Frame-Options", "SAMEORIGIN");
        String path = req.getRequestURI() == null ? "" : req.getRequestURI().substring(req.getContextPath().length());
        if (GameLockRules.isEngineAsset(path)) {
            Cookie[] cs = req.getCookies();
            String t = cs == null ? null : Arrays.stream(cs).filter(c -> GameLockRules.COOKIE.equals(c.getName())).map(Cookie::getValue).findFirst().orElse(null);
            if (!GameLockRules.valid(key, t, System.currentTimeMillis())) {
                res.setStatus(403); res.setContentType("text/plain;charset=UTF-8");
                res.getWriter().write("Surya Fish Adda games open only inside the app (port 8093).");
                return;
            }
            res.setHeader("Cache-Control", "private, no-store");
        }
        chain.doFilter(req, res);
        if (GameLockRules.isEngineAsset(path)) res.setHeader("Cache-Control", "private, no-store");
    }
}
