package com.webnine.suryafishadda.service;

import org.apache.camel.ProducerTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Hands an event to Camel (seda queue - the order request never waits for screens or SMS). */
@Service
public class Events {
    private static final Logger log = LoggerFactory.getLogger(Events.class);
    public static final String QUEUE = "seda:bookingEvents?size=5000&blockWhenFull=false";
    private final ProducerTemplate producer;

    public Events(ProducerTemplate producer) { this.producer = producer; }

    public void publish(String type, Object data, String phone) {
        try {
            producer.asyncSendBody(QUEUE, new Dto.Event(type, data, phone));
        } catch (RuntimeException e) {
            log.warn("event {} not queued: {}", type, e.getMessage());
        }
    }
}
