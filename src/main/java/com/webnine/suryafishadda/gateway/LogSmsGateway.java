package com.webnine.suryafishadda.gateway;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/** Offline / demo: the message only goes to the log. Always ready, so it is the last in line. */
@Component
@Order(99)
public class LogSmsGateway implements SmsGateway {
    private static final Logger log = LoggerFactory.getLogger(LogSmsGateway.class);
    @Override public String name() { return "log"; }
    @Override public boolean ready() { return true; }
    @Override public void send(String to, String text) { log.info("[SMS (log only) to {}] {}", to, text); }
}
