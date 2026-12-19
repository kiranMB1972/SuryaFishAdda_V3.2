package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * V1.2 - database watchdog while the app runs (the Camel housekeeping route calls check() every 25 s).
 * A cheap "SELECT 1" with a 5-second limit. A change UP -> DOWN or DOWN -> UP is logged, sent to the admin screens
 * (top-right panel, spoken) and texted to the hotel alert number. /api/info carries the current state.
 */
@Service
public class DbHealthService {
    private static final Logger log = LoggerFactory.getLogger(DbHealthService.class);
    private final JdbcTemplate jdbc;
    private final FishAddaProperties props;
    private final Events events;
    private final SmsService sms;
    private final Clock clock;

    private volatile boolean up = true;
    private volatile String message = "";
    private volatile String checkedAt = "";
    private volatile long latencyMs = -1;

    public DbHealthService(JdbcTemplate jdbc, FishAddaProperties props, Events events, SmsService sms, Clock clock) {
        this.jdbc = jdbc; this.props = props; this.events = events; this.sms = sms; this.clock = clock;
        this.jdbc.setQueryTimeout(5);
    }

    public String kind() { return props.db().cloud() ? "AIVEN" : (props.db().forceOffline() ? "OFFLINE_FORCED" : "OFFLINE"); }

    public void check() {
        long t0 = System.nanoTime();
        boolean nowUp;
        String msg;
        try {
            jdbc.queryForObject("SELECT 1", Integer.class);
            nowUp = true;
            msg = "";
        } catch (RuntimeException e) {
            nowUp = false;
            Throwable root = e;
            while (root.getCause() != null) root = root.getCause();
            msg = String.valueOf(root.getMessage()).replaceAll("\\s+", " ");
            if (msg.length() > 160) msg = msg.substring(0, 160) + "...";
        }
        latencyMs = (System.nanoTime() - t0) / 1_000_000;
        checkedAt = BusinessRules.format(BusinessRules.nowIndia(clock));
        ProcessLog.info(ProcessLog.JAVA, "db.check", kind() + (nowUp ? " UP" : " DOWN"), latencyMs);          // V2.2: every check is on the record
        boolean changed = nowUp != up;
        up = nowUp;
        message = msg;
        if (changed) {
            String text = nowUp ? "Database is UP again (" + kind() + ")." : "Database is DOWN (" + kind() + "): " + msg;
            if (nowUp) log.info(text); else log.error(text);
            ProcessLog.record(ProcessLog.JAVA, nowUp ? ProcessLog.INFO : ProcessLog.ERROR, nowUp ? "update.db-up" : "db.down", text, latencyMs);   // V2.2: UP/DOWN change -> Updates.log, a DOWN is also an error
            if (!nowUp) ProcessLog.record(ProcessLog.JAVA, ProcessLog.INFO, "update.db-down", text, latencyMs);
            events.publish("db-status", status(), null);
            String to = props.sms() == null ? null : BusinessRules.normaliseIndianMobile(props.sms().alertTo());
            if (to != null) sms.send(to, props.name() + ": " + (nowUp ? "database is back UP." : "DATABASE DOWN - online orders stopped. Check Aiven console."));
        }
    }

    public boolean isUp() { return up; }

    public Map<String, Object> status() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("kind", kind());
        m.put("up", up);
        m.put("checkedAt", checkedAt);
        m.put("latencyMs", latencyMs);
        m.put("message", message);
        return m;
    }
}
