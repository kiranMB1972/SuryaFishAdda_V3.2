package com.webnine.suryafishadda.v41.dispatch;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.*;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class DispatchServiceTest {
    private static final Logger log = LoggerFactory.getLogger(DispatchServiceTest.class);
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-16T08:00:00Z"), ZoneId.of("Asia/Kolkata"));

    static class Fake implements DispatchChannel {
        final String n, g; final boolean ok; int calls;
        Fake(String n, String g, boolean ok) { this.n = n; this.g = g; this.ok = ok; }
        public String name() { return n; } public String group() { return g; } public boolean ready() { return true; }
        public void send(String to, String s, String b) throws Exception { calls++; if (!ok) throw new IllegalStateException("down"); }
    }
    private OutboxMessage row() { return new OutboxMessage("id1", "k:p", "PHONE", "SMS", "+919986100110", null, "paid", LocalDateTime.now(clock)); }
    private DispatchService svc(OutboxRepository r, DispatchChannel... c) { return new DispatchService(r, List.of(c), clock, true, "a,b,c"); }

    @Test void failsOverToTheNextChannel() {
        OutboxRepository r = mock(OutboxRepository.class);
        Fake a = new Fake("a", "PHONE", false), b = new Fake("b", "PHONE", true);
        OutboxMessage m = row();
        svc(r, a, b).attempt(m);
        assertEquals("SENT", m.getStatus()); assertEquals("b", m.getChannel()); assertEquals(1, a.calls);
        log.info("failover ok: a failed, b sent");
    }

    @Test void allDownMeansRetryThenFailed() {
        OutboxRepository r = mock(OutboxRepository.class);
        DispatchService s = svc(r, new Fake("a", "PHONE", false));
        OutboxMessage m = row();
        s.attempt(m);
        assertEquals("RETRY", m.getStatus()); assertEquals(1, m.getAttempts()); assertTrue(m.getNextAttemptAt().isAfter(LocalDateTime.now(clock)));
        m.setAttempts(6); s.attempt(m);
        assertEquals("FAILED", m.getStatus());
    }

    @Test void noChannelConfiguredIsLogOnlyNotARetryStorm() {
        OutboxRepository r = mock(OutboxRepository.class);
        OutboxMessage m = row();
        svc(r).attempt(m);
        assertEquals("SENT", m.getStatus()); assertEquals("log-only", m.getChannel());
    }

    @Test void duplicateKeyIsQueuedOnce() {
        OutboxRepository r = mock(OutboxRepository.class);
        when(r.existsByDedupeKey("k:p")).thenReturn(true);
        assertEquals(0, svc(r, new Fake("a", "PHONE", true)).enqueue("SMS", "+919986100110", null, null, "x", "k"));
        verify(r, never()).save(any());
    }

    @Test void phoneAndEmailRowsAreBothQueued() {
        OutboxRepository r = mock(OutboxRepository.class);
        assertEquals(2, svc(r, new Fake("a", "PHONE", true)).enqueue("SMS", "+919986100110", "hotel@x.com", "s", "x", null));
    }

    @Test void demoteMovesAFailingChannelToTheEnd() {
        OutboxRepository r = mock(OutboxRepository.class);
        DispatchService s = svc(r, new Fake("a", "PHONE", false), new Fake("b", "PHONE", true));
        for (int i = 0; i < 3; i++) s.attempt(row());
        assertTrue(s.advice().stream().anyMatch(x -> x.get("action").equals("demote:a")));
        s.apply("demote:a");
        assertEquals(List.of("b", "c", "a"), s.status().get("order"));
    }
}
