package com.webnine.suryafishadda.web;

import com.webnine.suryafishadda.service.EventHub;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Live updates for the admin screens: GET /api/stream?token=... (EventSource; the token is checked by AuthInterceptor). */
@RestController
public class StreamController {
    private final EventHub hub;

    public StreamController(EventHub hub) { this.hub = hub; }

    @GetMapping(value = "/api/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() { return hub.subscribe(); }
}
