package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.AsyncRunner;
import com.webnine.suryafishadda.gateway.SmsGateway;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.CompletableFuture;

/**
 * SMS out, NON-BLOCKING (V1.2): the first ready SmsGateway (Twilio when set up, else the log) sends it on a virtual
 * thread. The caller gets a CompletableFuture (true = sent) and never waits for the network.
 */
@Service
public class SmsService {
    private static final Logger log = LoggerFactory.getLogger(SmsService.class);
    private final List<SmsGateway> gateways;
    private final AsyncRunner async;

    private final com.webnine.suryafishadda.v41.dispatch.DispatchService dispatch;                       // V4.1: guaranteed outbox
    private final String alertTo, alertEmail;

    public SmsService(List<SmsGateway> gateways, AsyncRunner async, com.webnine.suryafishadda.v41.dispatch.DispatchService dispatch,
                      @org.springframework.beans.factory.annotation.Value("${fishadda.sms.alert-to:}") String alertTo,
                      @org.springframework.beans.factory.annotation.Value("${fishadda.dispatch.alert-email:}") String alertEmail) {
        this.gateways = gateways; this.async = async; this.dispatch = dispatch; this.alertTo = alertTo; this.alertEmail = alertEmail;
    }

    public CompletableFuture<Boolean> send(String phone, String text) {
        if (phone == null || phone.isBlank()) return CompletableFuture.completedFuture(false);
        // V4.1: the message is written to the outbox first (survives a restart); the Camel dispatcher sends it, fails over and retries.
        if (dispatch.enabled()) {
            boolean hotel = !alertTo.isBlank() && phone.replaceAll("\\D", "").endsWith(alertTo.replaceAll("\\D", ""));
            try {
                dispatch.enqueue("SMS", phone, hotel ? alertEmail : null, "Surya Fish Adda alert", text, null);
                return CompletableFuture.completedFuture(true);
            } catch (RuntimeException e) {       // V4.1.1: outbox unavailable -> never lose the message, send it directly as before V4.1
                log.warn("Outbox unavailable ({}), sending directly", e.getClass().getSimpleName());
            }
        }
        SmsGateway g = gateways.stream().filter(SmsGateway::ready).findFirst().orElse(null);
        if (g == null) return CompletableFuture.completedFuture(false);
        return async.supply(() -> {
            try {
                g.send(phone, text);
                if (!"log".equals(g.name())) log.info("SMS sent to {} via {}", phone, g.name());
                return true;
            } catch (Exception e) {
                log.warn("SMS to {} via {} failed ({}): {}", phone, g.name(), e.getClass().getSimpleName(), text);
                return false;
            }
        });
    }
}
