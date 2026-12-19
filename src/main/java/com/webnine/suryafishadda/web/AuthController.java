package com.webnine.suryafishadda.web;

import com.webnine.suryafishadda.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/** Admin login only (customers order without any login). */
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    public record LoginRequest(String username, String password) {}

    private final AuthService auth;

    public AuthController(AuthService auth) { this.auth = auth; }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody LoginRequest r) { return out(auth.staffLogin(r.username(), r.password())); }

    @GetMapping("/me")
    public Map<String, Object> me(HttpServletRequest req) { return out((AuthService.Session) req.getAttribute(AuthInterceptor.SESSION)); }

    @PostMapping("/logout")
    public Map<String, Object> logout(@RequestHeader(value = "X-Auth-Token", required = false) String token) {
        auth.logout(token);
        return Map.of("ok", true);
    }

    static Map<String, Object> out(AuthService.Session s) {
        Map<String, Object> m = new HashMap<>();
        m.put("token", s.token());
        m.put("role", s.role().name());
        m.put("username", s.username());
        m.put("displayName", s.displayName());
        return m;
    }
}
