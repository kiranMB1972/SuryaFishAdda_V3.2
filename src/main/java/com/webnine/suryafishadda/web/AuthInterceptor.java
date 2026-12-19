package com.webnine.suryafishadda.web;

import com.webnine.suryafishadda.domain.Role;
import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.EnumSet;
import java.util.Set;

/** Who may call what. Token in header X-Auth-Token (or ?token= for the live-update stream). */
@Component
public class AuthInterceptor implements HandlerInterceptor {
    public static final String SESSION = "fishadda.session";
    private final AuthService auth;

    public AuthInterceptor(AuthService auth) { this.auth = auth; }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        if ("OPTIONS".equalsIgnoreCase(req.getMethod())) return true;
        String path = req.getRequestURI().substring(req.getContextPath().length());
        Set<Role> need = required(path);
        if (need == null) return true;                                   // public
        String token = req.getHeader("X-Auth-Token");
        if (token == null) token = req.getParameter("token");
        AuthService.Session s = auth.resolve(token)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_NEEDED", "Please log in"));
        if (!need.contains(s.role())) throw new ApiException(HttpStatus.FORBIDDEN, "NOT_ALLOWED", "Not allowed for " + s.role());
        req.setAttribute(SESSION, s);
        return true;
    }

    /** Admin-only areas; everything else (menu, ordering, tracking, info) is open - customers need no login. */
    static Set<Role> required(String path) {
        if (path.startsWith("/api/admin/") || path.startsWith("/api/staff/") || path.startsWith("/api/delivery/")
                || path.equals("/api/stream") || path.equals("/api/auth/me") || path.equals("/api/auth/logout")) return EnumSet.of(Role.ADMIN);
        return null;
    }
}
