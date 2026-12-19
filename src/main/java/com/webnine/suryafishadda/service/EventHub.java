package com.webnine.suryafishadda.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Live screen updates (Server-Sent Events) for the admin's counter / kitchen / delivery screens.
 * Customers' phones simply poll their own order every few seconds (lighter, works on any phone).
 */
@Service
public class EventHub {
    private static final Logger log = LoggerFactory.getLogger(EventHub.class);

    private record Client(SseEmitter emitter) {}

    private final Map<SseEmitter, Client> clients = new ConcurrentHashMap<>();

    public SseEmitter subscribe() {
        SseEmitter e = new SseEmitter(0L);
        Client c = new Client(e);
        clients.put(e, c);
        e.onCompletion(() -> clients.remove(e));
        e.onTimeout(() -> clients.remove(e));
        e.onError(x -> clients.remove(e));
        send(c, "hello", Map.of("ok", true));
        return e;
    }

    /** Called by the Camel route for every booking event. */
    public void publish(Dto.Event ev) {
        for (Client c : clients.values()) send(c, ev.type(), ev.data());
    }

    /** Keeps connections alive through proxies and drops dead ones (Camel timer, every 25 s). */
    public void heartbeat() {
        for (Client c : clients.values()) send(c, "ping", Map.of("t", System.currentTimeMillis()));
    }

    public int count() { return clients.size(); }

    private void send(Client c, String name, Object data) {
        try {
            c.emitter().send(SseEmitter.event().name(name).data(data, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException e) {
            clients.remove(c.emitter());
            log.debug("SSE client dropped: {}", e.getMessage());
        }
    }
}
