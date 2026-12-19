package com.webnine.suryafishadda.v22.runlog;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * POST /api/v22/clientlog - the pages report what they did (page views, language changes, welcome start / end, aquarium quality level, sound on / off,
 * buttons, load times of every JS / CSS file, JavaScript errors and exceptions, files that failed to load, slow moments). Public (customers need no login),
 * so it is limited: 150 lines a minute, 50 per batch, short fixed-shape action names, secrets removed by the process log. Source = WEB.
 */
@RestController
@RequestMapping("/api/v22/clientlog")
public class ClientLogController {
    public record Ev(String k, String a, String d, Long ms) {}
    public record Batch(List<Ev> events) {}

    private final ClientLogRules.Limiter limiter = new ClientLogRules.Limiter();

    @PostMapping
    public ResponseEntity<Void> take(@RequestBody Batch b) {
        if (b == null || b.events() == null) return ResponseEntity.noContent().build();
        long now = System.currentTimeMillis();
        int n = 0;
        for (Ev e : b.events()) {
            if (e == null || n++ >= ClientLogRules.MAX_PER_BATCH) break;
            if (!limiter.allow(now)) {
                if (limiter.dropped() == 1) ProcessLog.warn(ProcessLog.WEB, "ui.rate-limited", "the page sent more than " + ClientLogRules.MAX_PER_MINUTE + " lines a minute; the rest are dropped");
                break;
            }
            ProcessLog.record(ProcessLog.WEB, ClientLogRules.levelOf(e.k()), ClientLogRules.actionOf(e.k(), e.a()), e.d() == null ? "" : e.d(), e.ms() == null ? -1 : Math.max(-1, Math.min(e.ms(), 3_600_000L)));
        }
        ProcessLog.count("ui.batch");
        return ResponseEntity.noContent().build();
    }
}
