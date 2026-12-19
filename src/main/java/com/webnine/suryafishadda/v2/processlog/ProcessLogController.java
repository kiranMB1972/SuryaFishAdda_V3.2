package com.webnine.suryafishadda.v2.processlog;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * GET /api/admin/process-log?source=R|KONG|CAMEL|AI|JAVA&level=INFO|WARN|ERROR&limit=200 - the newest process-log lines for the Admin tab.
 * Under /api/admin/, so the existing login check (hotel admin only) already protects it.
 */
@RestController
@RequestMapping("/api/admin/process-log")
public class ProcessLogController {
    public record View(List<ProcessLog.Entry> entries, Map<String, Long> totals) {}

    @GetMapping
    public View view(@RequestParam(required = false) String source, @RequestParam(defaultValue = "INFO") String level, @RequestParam(defaultValue = "200") int limit) {
        return new View(ProcessLog.recent(source, level, limit), ProcessLog.counters());
    }
}
