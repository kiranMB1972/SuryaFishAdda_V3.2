package com.webnine.suryafishadda.v41.dispatch;

import org.apache.camel.builder.RouteBuilder;
import org.springframework.stereotype.Component;

/** V4.1 the Camel heartbeat: every 3 seconds the outbox is looked at. (No RabbitMQ - the database is the queue.) */
@Component
public class DispatchRoute extends RouteBuilder {
    private final DispatchService svc;
    public DispatchRoute(DispatchService svc) { this.svc = svc; }

    @Override public void configure() {
        from("timer:dispatch-outbox?period=3000&delay=5000&fixedRate=false").routeId("dispatch-outbox")
                .filter(e -> svc.enabled()).bean(svc, "process");
    }
}
