package com.webnine.suryafishadda.v5.instantpay;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * V5.0 Rs 1 instant check.
 *   owner's phone:  POST /api/v5/bank-sms        header X-Bank-Key: <BANK_SMS_KEY>   body {"text": "<the bank SMS>"}
 *   owners' link:   GET  /api/v5/approve/{token} (page)   POST /api/v5/approve/{token}/yes | /no
 */
@RestController
public class InstantPayController {
    private final InstantPayService svc;
    public InstantPayController(InstantPayService svc) { this.svc = svc; }

    public record Sms(String text, String message) {}

    @PostMapping("/api/v5/bank-sms")
    public ResponseEntity<Map<String, Object>> bankSms(@RequestHeader(value = "X-Bank-Key", required = false) String key, @RequestBody Sms body) {
        if (!svc.bankSmsReady()) return ResponseEntity.status(404).body(Map.of("error", "off"));
        if (!svc.keyOk(key)) return ResponseEntity.status(401).body(Map.of("error", "key"));
        String text = body.text() != null ? body.text() : body.message();      // SMS forwarder apps call the field "text" or "message"
        return ResponseEntity.ok(Map.of("confirmed", svc.bankSms(text)));
    }

    @GetMapping(value = "/api/v5/approve/{token}", produces = MediaType.TEXT_HTML_VALUE + ";charset=UTF-8")
    public String page(@PathVariable String token) { return svc.page(token); }

    @PostMapping(value = "/api/v5/approve/{token}/yes", produces = MediaType.TEXT_HTML_VALUE + ";charset=UTF-8")
    public String yes(@PathVariable String token) { return svc.decide(token, true); }

    @PostMapping(value = "/api/v5/approve/{token}/no", produces = MediaType.TEXT_HTML_VALUE + ";charset=UTF-8")
    public String no(@PathVariable String token) { return svc.decide(token, false); }
}
