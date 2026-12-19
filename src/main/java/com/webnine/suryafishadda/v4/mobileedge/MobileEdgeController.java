package com.webnine.suryafishadda.v4.mobileedge;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * V4 microservice: GET /api/v4/edge-policy -> {"mobileGate":"strict|prefer|off"}.
 * Set by fishadda.edge.mobile-gate (Render: environment variable FISHADDA_MOBILE_GATE). The front end asks only when a phone
 * is NOT in Edge, so PCs and phone Edge never wait for this call.
 */
@RestController
public class MobileEdgeController {
    private final String mode;

    public MobileEdgeController(@Value("${fishadda.edge.mobile-gate:strict}") String configured) {
        this.mode = MobileEdgeRules.mode(configured);
        ProcessLog.info(ProcessLog.JAVA, "mobile-edge.mode", mode);
    }

    @GetMapping("/api/v4/edge-policy")
    public Map<String, Object> policy(@RequestHeader(value = "User-Agent", required = false) String ua) {
        boolean gated = MobileEdgeRules.gated(ua, mode);
        ProcessLog.info(ProcessLog.JAVA, "mobile-edge.ask", MobileEdgeRules.describe(ua) + (gated ? " -> Open-in-Edge screen" : " -> app opens") + " (mode " + mode + ")");
        return Map.of("mobileGate", mode, "gated", gated, "device", MobileEdgeRules.describe(ua));
    }
}
