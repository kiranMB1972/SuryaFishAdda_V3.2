package com.webnine.suryafishadda.v2.launcher;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import java.io.File;
import java.util.Map;

/**
 * GET /api/v2/edge/open[?route=#/admin] - asks the small Edge-launcher service (services/edge-launcher/EdgeLauncher.java) to close the
 * app's old Edge window and open ONE fresh one. Used when a link Ctrl+clicked in the command window lands in Chrome. This PC only.
 */
@RestController
@RequestMapping("/api/v2/edge")
public class EdgeLaunchController {
    private final int port;

    public EdgeLaunchController(@Value("${server.port:8093}") int port) { this.port = port; }

    @GetMapping("/open")
    public ResponseEntity<Map<String, Object>> open(HttpServletRequest req, @RequestParam(required = false) String route) {
        if (!EdgeOpenRules.isThisPc(req.getRemoteAddr())) {
            ProcessLog.warn(ProcessLog.JAVA, "edge.refused", "a request from " + req.getRemoteAddr() + " (not this PC) was refused");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("opened", false, "reason", "THIS_PC_ONLY"));
        }
        File script = new File("services/edge-launcher/EdgeLauncher.java");
        if (!script.isFile()) {
            ProcessLog.error(ProcessLog.JAVA, "edge.launcher-missing", script.getPath() + " not found");
            return ResponseEntity.ok(Map.of("opened", false, "reason", "LAUNCHER_MISSING"));
        }
        try {
            String java = System.getProperty("java.home") + File.separator + "bin" + File.separator + "java";
            new ProcessBuilder(java, script.getPath(), EdgeOpenRules.url(port, route)).inheritIO().start();
            ProcessLog.info(ProcessLog.JAVA, "edge.opened", EdgeOpenRules.url(port, route));
            return ResponseEntity.ok(Map.of("opened", true));
        } catch (Exception e) {
            ProcessLog.error(ProcessLog.JAVA, "edge.start-failed", e.getClass().getSimpleName() + ": " + e.getMessage());
            return ResponseEntity.ok(Map.of("opened", false, "reason", "START_FAILED"));
        }
    }
}
