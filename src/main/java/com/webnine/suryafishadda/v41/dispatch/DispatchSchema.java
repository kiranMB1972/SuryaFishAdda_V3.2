package com.webnine.suryafishadda.v41.dispatch;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * V4.1.1 safety net: makes sure the V4.0 / V4.1 tables exist even when Hibernate's ddl-auto=update did not create them
 * (the owner's Aiven MySQL had no dispatch_outbox). Plain "CREATE TABLE IF NOT EXISTS" - works on H2 and MySQL, never touches an existing table.
 * The same SQL is in docs/sql/01_schema.sql for DBeaver.
 */
@Component
public class DispatchSchema {
    public static final List<String> DDL = List.of(
            "CREATE TABLE IF NOT EXISTS dispatch_outbox (id VARCHAR(36) NOT NULL PRIMARY KEY, dedupe_key VARCHAR(80) NOT NULL, grp VARCHAR(8) NOT NULL, kind VARCHAR(40), target VARCHAR(120), "
                    + "subject VARCHAR(160), body VARCHAR(1000) NOT NULL, status VARCHAR(10) NOT NULL, channel VARCHAR(30), attempts INT NOT NULL, next_attempt_at DATETIME(6) NOT NULL, "
                    + "last_error VARCHAR(300), created_at DATETIME(6) NOT NULL, sent_at DATETIME(6), CONSTRAINT ux_outbox_key UNIQUE (dedupe_key))",
            "CREATE TABLE IF NOT EXISTS booking_retest (customer_key VARCHAR(36) NOT NULL PRIMARY KEY, business_date DATE NOT NULL, token_no INT NOT NULL, state VARCHAR(12) NOT NULL, "
                    + "upi_ref VARCHAR(40), claimed_at DATETIME(6), confirmed_at DATETIME(6))");

    private final JdbcTemplate jdbc;
    public DispatchSchema(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @PostConstruct
    public void ensure() {
        DDL.forEach(sql -> {
            try { jdbc.execute(sql); }
            catch (RuntimeException e) { ProcessLog.warn(ProcessLog.JAVA, "dispatch.schema", "could not create a table (does the database user have CREATE rights?): " + e.getMessage()); }
        });
    }
}
