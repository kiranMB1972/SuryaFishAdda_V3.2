package com.webnine.suryafishadda.v21.noticepolicy;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** GET /api/v21/notice-policy - when a top-right notice may appear and how long it may live. Public (no login). */
@RestController
public class NoticePolicyController {
    @GetMapping("/api/v21/notice-policy")
    public NoticePolicy.Settings policy() { return NoticePolicy.defaults(); }
}
