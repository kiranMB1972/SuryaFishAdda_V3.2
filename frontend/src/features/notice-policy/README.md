# notice-policy

Notice life rules (V2.1), fixes the repeating 'Voice for ...' zombie. Numbers come from Java (`v21/noticepolicy/NoticePolicy`, Streams) via GET /api/v21/notice-policy; the browser applies them (JS has no Java Streams, array pipelines are used). Same text within 1.5 s is dropped; 'once' notices show once; a watchdog removes overdue panels. Tests: `policy.test.mjs`.
