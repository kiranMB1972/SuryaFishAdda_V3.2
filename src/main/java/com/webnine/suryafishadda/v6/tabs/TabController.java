package com.webnine.suryafishadda.v6.tabs;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * V6.0  POST /api/v6/tabs/beat {id, at, device}   every 3 s from each page on this PC -> {action, tabs}
 *       POST /api/v6/tabs/bye  {id}               the page is closing
 *       POST /api/v6/tabs/stop                      (this PC only) StopApplication.bat / Run_All.bat -> {tabs}
 * Not written to the request log (it would fill it every 3 s); the first beat of each device kind and every stop are logged once.
 */
@RestController
public class TabController {
    private final TabRegistry reg = new TabRegistry();
    private final Set<String> seenDevices = ConcurrentHashMap.newKeySet();

    public record Beat(String id, Long at, String device) {}

    @PostMapping("/api/v6/tabs/beat")
    public Map<String, Object> beat(HttpServletRequest req, @RequestBody Beat b) {
        if (!TabRegistry.tracked(req.getRemoteAddr(), req.getHeader("X-Forwarded-For"))) return Map.of("action", "off");
        String device = b.device() == null ? "" : b.device();
        if (!device.isBlank() && seenDevices.add(device)) ProcessLog.info(ProcessLog.JAVA, "tabs.device", "this PC opened the app on: " + device);
        return reg.beat(b.id(), b.at() == null ? 0 : b.at(), device, System.currentTimeMillis());
    }

    @PostMapping("/api/v6/tabs/bye")
    public Map<String, Object> bye(@RequestBody Beat b) { reg.bye(b.id()); return Map.of("ok", true); }

    @PostMapping("/api/v6/tabs/stop")
    public ResponseEntity<Map<String, Object>> stop(HttpServletRequest req) {
        if (!TabRegistry.tracked(req.getRemoteAddr(), req.getHeader("X-Forwarded-For"))) return ResponseEntity.status(403).body(Map.of("error", "this PC only"));
        int n = reg.stop(System.currentTimeMillis());
        ProcessLog.info(ProcessLog.JAVA, "tabs.stop", n + " open tab(s) told to close (any browser)");
        return ResponseEntity.ok(Map.of("tabs", n));
    }
}
