package com.webnine.suryafishadda.v2.processlog;

import org.apache.camel.Exchange;
import org.apache.camel.spi.CamelEvent;
import org.apache.camel.support.EventNotifierSupport;
import org.springframework.stereotype.Component;

/**
 * Camel's own event hook: every route start / stop, every finished run of every route, every failure is written to the process log.
 * Camel Spring Boot registers any EventNotifier bean by itself - the routes in camel/OrderRoutes.java are not touched.
 */
@Component
public class CamelProcessNotifier extends EventNotifierSupport {
    @Override
    public boolean isEnabled(CamelEvent event) {
        return event instanceof CamelEvent.RouteStartedEvent || event instanceof CamelEvent.RouteStoppedEvent
                || event instanceof CamelEvent.CamelContextStartedEvent || event instanceof CamelEvent.CamelContextStoppingEvent
                || event instanceof CamelEvent.ExchangeCompletedEvent || event instanceof CamelEvent.ExchangeFailedEvent
                || event instanceof CamelEvent.ExchangeFailureHandledEvent;
    }

    @Override
    public void notify(CamelEvent event) {
        try {
            if (event instanceof CamelEvent.CamelContextStartedEvent) ProcessLog.info(ProcessLog.CAMEL, "context.started", "Camel is running inside the application");
            else if (event instanceof CamelEvent.CamelContextStoppingEvent) ProcessLog.info(ProcessLog.CAMEL, "context.stopping", "Camel is shutting down");
            else if (event instanceof CamelEvent.RouteStartedEvent e) ProcessLog.info(ProcessLog.CAMEL, "route.started", "route=" + e.getRoute().getRouteId());
            else if (event instanceof CamelEvent.RouteStoppedEvent e) ProcessLog.info(ProcessLog.CAMEL, "route.stopped", "route=" + e.getRoute().getRouteId());
            else if (event instanceof CamelEvent.ExchangeCompletedEvent e) {
                Exchange x = e.getExchange();
                long ms = x.getClock().elapsed();
                String route = CamelEventRules.routeOf(x.getFromRouteId());
                ProcessLog.record(ProcessLog.CAMEL, CamelEventRules.levelFor(ms), CamelEventRules.actionFor(ms), "route=" + route, ms);
                ProcessLog.count("camel." + route);
            } else if (event instanceof CamelEvent.ExchangeFailedEvent e) {
                Exchange x = e.getExchange();
                Exception ex = x.getException();
                ProcessLog.error(ProcessLog.CAMEL, "route.failed", "route=" + CamelEventRules.routeOf(x.getFromRouteId()) + " cause=" + (ex == null ? "unknown" : ex.getClass().getSimpleName() + ": " + ex.getMessage()), x.getClock().elapsed());
                ProcessLog.count("camel.failed");
            } else if (event instanceof CamelEvent.ExchangeFailureHandledEvent e) {
                Exchange x = e.getExchange();
                Exception ex = x.getProperty(Exchange.EXCEPTION_CAUGHT, Exception.class);
                ProcessLog.error(ProcessLog.CAMEL, "route.failure-handled", "route=" + CamelEventRules.routeOf(x.getFromRouteId()) + " cause=" + (ex == null ? "unknown" : ex.getClass().getSimpleName() + ": " + ex.getMessage()) + " (the app keeps running)", x.getClock().elapsed());
                ProcessLog.count("camel.failed");
            }
        } catch (RuntimeException ignored) { /* logging must never stop a route */ }
    }
}
