package com.webnine.suryafishadda.v41.dispatch;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Hotel admin only (the /api/staff/ interceptor already checks the login). */
@RestController
public class DispatchController {
    private final DispatchService svc;
    public DispatchController(DispatchService svc) { this.svc = svc; }

    @GetMapping("/api/staff/v41/dispatch") public Map<String, Object> status() { return svc.status(); }

    public record Apply(String action) { }
    @PostMapping("/api/staff/v41/dispatch/apply") public Map<String, String> apply(@RequestBody Apply a) { return Map.of("result", svc.apply(a == null ? null : a.action())); }
}
