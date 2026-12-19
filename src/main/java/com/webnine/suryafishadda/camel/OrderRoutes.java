package com.webnine.suryafishadda.camel;

import com.webnine.suryafishadda.service.*;
import org.apache.camel.builder.RouteBuilder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * The Camel routes (inside the same application - no extra server or port):
 *  bookingEvents : every booking event -> live screens (SSE) + SMS (wire-tapped, never slows the screens)
 *  pendingSweep  : every 5 s, auto-cancel online orders whose delivery address was not confirmed in time
 *  housekeeping  : every 25 s, SSE heartbeat + expired logins removed + database watchdog (V1.2) + tomorrow's token counter
 *  watchdog      : every 60 s, the V1.2 guardian (late kitchen / delivery, unverified UPI, dishes at a loss)
 *  eod           : end-of-day profit / loss report (fired by the 22:15 schedule or the Admin button)
 */
@Component
public class OrderRoutes extends RouteBuilder {
    private final EventHub hub;
    private final NotificationService notifications;
    private final PendingOrderService pending;
    private final AuthService auth;
    private final TokenService tokens;
    private final ReportService reports;
    private final DbHealthService db;
    private final WatchdogService watchdog;

    public OrderRoutes(EventHub hub, NotificationService notifications, PendingOrderService pending, AuthService auth,
                       TokenService tokens, ReportService reports, DbHealthService db, WatchdogService watchdog) {
        this.hub = hub; this.notifications = notifications; this.pending = pending; this.auth = auth; this.tokens = tokens;
        this.reports = reports; this.db = db; this.watchdog = watchdog;
    }

    @Override
    public void configure() {
        onException(Exception.class).handled(true)
            .log(org.apache.camel.LoggingLevel.WARN, "Camel route ${routeId} problem (app keeps running): ${exception.message}");

        from(Events.QUEUE).routeId("bookingEvents")
            .wireTap("seda:notify?size=5000&blockWhenFull=false")
            .process(e -> hub.publish(e.getIn().getBody(Dto.Event.class)));

        from("seda:notify?size=5000&blockWhenFull=false").routeId("notify")
            .process(e -> notifications.onEvent(e.getIn().getBody(Dto.Event.class)));

        from("timer:pendingSweep?period=5000&delay=5000").routeId("pendingSweep")
            .process(e -> pending.expireOverdue());

        from("timer:housekeeping?period=25000&delay=10000").routeId("housekeeping")
            .process(e -> {
                hub.heartbeat();
                auth.purgeExpired();
                db.check();                                    // V1.2 database watchdog
                if (db.isUp()) tokens.ensure(reports.today().plusDays(1));
            });

        // V1.2 guardian: late kitchen / delivery, unverified UPI, dishes at a loss - announced once each
        from("timer:watchdog?period=60000&delay=30000").routeId("watchdog")
            .filter(e -> db.isUp())
            .process(e -> watchdog.watch());

        from("direct:eod").routeId("eod")
            .process(e -> {
                LocalDate day = e.getIn().getBody(LocalDate.class);
                e.getMessage().setBody(reports.run(day != null ? day : reports.today()));
            });
    }
}
