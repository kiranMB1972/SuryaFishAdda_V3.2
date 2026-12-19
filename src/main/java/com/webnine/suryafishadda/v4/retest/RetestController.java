package com.webnine.suryafishadda.v4.retest;

import com.webnine.suryafishadda.service.BusinessRules;
import com.webnine.suryafishadda.v4.bill.BillService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * V4.0 endpoints.
 *   customer:  GET  /api/v4/retest/{key}            state + net amount        POST /api/v4/retest/{key}/claim  {"upiRef":"..."}
 *              GET  /api/v4/bill/{key}              the bill PDF (only when paid)
 *   hotel:     GET  /api/staff/v4/retest/{date}     Rs 1 tests waiting         POST /api/staff/v4/retest/{date}/{token}/confirm | /reject
 */
@RestController
public class RetestController {
    private final RetestService retest;
    private final BillService bills;
    private final Clock clock;

    public RetestController(RetestService retest, BillService bills, Clock clock) { this.retest = retest; this.bills = bills; this.clock = clock; }

    public record Claim(String upiRef) { }

    @GetMapping("/api/v4/retest/{key}")
    public Map<String, Object> state(@PathVariable String key) { return retest.view(key); }

    @PostMapping("/api/v4/retest/{key}/claim")
    public Map<String, Object> claim(@PathVariable String key, @RequestBody(required = false) Claim r) { return retest.claim(key, r == null ? null : r.upiRef()); }

    @GetMapping("/api/v4/bill/{key}")
    public ResponseEntity<byte[]> bill(@PathVariable String key) {
        byte[] pdf = bills.pdf(key);
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"SuryaFishAdda-bill.pdf\"").body(pdf);
    }

    @GetMapping("/api/staff/v4/retest")
    public List<Map<String, Object>> waiting(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return retest.waiting(date != null ? date : BusinessRules.nowIndia(clock).toLocalDate());
    }

    @PostMapping("/api/staff/v4/retest/{date}/{token}/confirm")
    public Map<String, Object> confirm(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, @PathVariable int token) { return retest.answer(date, token, true); }

    @PostMapping("/api/staff/v4/retest/{date}/{token}/reject")
    public Map<String, Object> reject(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, @PathVariable int token) { return retest.answer(date, token, false); }
}
