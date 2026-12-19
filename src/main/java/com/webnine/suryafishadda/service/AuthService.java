package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.AppUser;
import com.webnine.suryafishadda.domain.Role;
import com.webnine.suryafishadda.repo.AppUserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/** Admin logins and sessions (kept in memory; a restart just asks the admin to log in again). Customers never log in. */
@Service
public class AuthService {

    public record Session(String token, String username, Role role, String displayName, String phone, Instant expires) {
    }

    private final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final Duration life;

    public AuthService(AppUserRepository users, PasswordEncoder encoder, FishAddaProperties props) {
        this.users = users;
        this.encoder = encoder;
        this.life = Duration.ofHours(Math.max(1, props.sessionHours()));
    }

    public Session staffLogin(String username, String password) {
        AppUser u = username == null ? null : users.findById(username.trim().toLowerCase()).orElse(null);
        if (u == null || !u.isActive() || password == null || !encoder.matches(password, u.getPasswordHash()))
            throw new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED", "Wrong user name or password");
        return open(u.getUsername(), u.getRole(), u.getDisplayName(), u.getPhone());
    }

    public Optional<Session> resolve(String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        Session s = sessions.get(token);
        if (s == null) return Optional.empty();
        if (s.expires().isBefore(Instant.now())) { sessions.remove(token); return Optional.empty(); }
        return Optional.of(s);
    }

    public void logout(String token) { if (token != null) sessions.remove(token); }

    /** Drop expired sessions (called by the Camel housekeeping timer). */
    public void purgeExpired() { Instant now = Instant.now(); sessions.values().removeIf(s -> s.expires().isBefore(now)); }

    private Session open(String username, Role role, String displayName, String phone) {
        byte[] b = new byte[24];
        random.nextBytes(b);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
        Session s = new Session(token, username, role, displayName, phone, Instant.now().plus(life));
        sessions.put(token, s);
        return s;
    }
}
