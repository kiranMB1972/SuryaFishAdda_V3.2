package com.webnine.suryafishadda.v42.doorstep;

import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.Map;

/**
 * V4.2.2 door-step confirmation.
 *   customer: GET /api/v42/doorstep/{key}   POST /api/v42/doorstep/{key}/confirm  {lat, lng, accuracyMetres, addressText, landmark}
 *   hotel:    GET /api/staff/v42/doorstep?keys=k1,k2   -> {customerKey: state}
 */
@RestController
public class DoorstepController {
    private final DoorstepService doorstep;
    public DoorstepController(DoorstepService doorstep) { this.doorstep = doorstep; }

    public record Confirm(Double lat, Double lng, Double accuracyMetres, String addressText, String landmark) {}

    @GetMapping("/api/v42/doorstep/{key}")
    public Map<String, Object> view(@PathVariable String key) { return doorstep.view(key); }

    @PostMapping("/api/v42/doorstep/{key}/confirm")
    public Map<String, Object> confirm(@PathVariable String key, @RequestBody Confirm r) {
        return doorstep.confirm(key, r.lat(), r.lng(), r.accuracyMetres(), r.addressText(), r.landmark());
    }

    @GetMapping("/api/staff/v42/doorstep")
    public Map<String, String> states(@RequestParam(defaultValue = "") String keys) {
        return doorstep.states(Arrays.stream(keys.split(",")).map(String::trim).filter(k -> k.length() == 36).toList());
    }
}
