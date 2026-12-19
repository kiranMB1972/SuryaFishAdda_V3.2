package com.webnine.suryafishadda.v24.complaint;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * V2.4 GET /api/admin/v24/complaint?day=10-Dec-2026&token=14&words=fish%20fry&window=15
 * Under /api/admin/, so the existing login check (hotel admin only) protects it. Read-only.
 */
@RestController
public class ComplaintController {
    private final ComplaintService service;

    public ComplaintController(ComplaintService service) { this.service = service; }

    @GetMapping("/api/admin/v24/complaint")
    public ComplaintRules.Result analyse(@RequestParam String day, @RequestParam(required = false) Integer token,
                                         @RequestParam(required = false) String words, @RequestParam(defaultValue = "15") int window) {
        return service.analyse(day, token, words, window);
    }
}
