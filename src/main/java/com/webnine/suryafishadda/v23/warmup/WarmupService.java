package com.webnine.suryafishadda.v23.warmup;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * V2.3 microservice "warmup": the moment the application is ready it asks ITS OWN public pages once, all at the same time and without blocking
 * (java.net.http async + CompletableFuture). Spring MVC, Jackson, the database pool and the first queries are then already warm when the first customer's
 * Edge window asks - the first screen no longer pays the "cold start" price. Read-only, local, never throws, never delays anything.
 */
@Component
public class WarmupService {
    private final String base;

    public WarmupService(@Value("${server.port:8093}") int port) { this.base = "http://localhost:" + port; }

    @EventListener(ApplicationReadyEvent.class)
    public void warm() {
        try {
            long t0 = System.nanoTime();
            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
            AtomicInteger failed = new AtomicInteger();
            List<CompletableFuture<Long>> calls = WarmupRules.paths().stream().filter(p -> WarmupRules.isSafe(base, p)).map(p -> {
                long s = System.nanoTime();
                HttpRequest r = HttpRequest.newBuilder(URI.create(base + p)).timeout(Duration.ofSeconds(10)).header("X-Warmup", "1").GET().build();
                return client.sendAsync(r, HttpResponse.BodyHandlers.discarding())
                        .thenApply(resp -> (System.nanoTime() - s) / 1_000_000)
                        .exceptionally(e -> { failed.incrementAndGet(); return -1L; });
            }).toList();
            CompletableFuture.allOf(calls.toArray(new CompletableFuture[0])).thenRun(() ->
                    ProcessLog.info(ProcessLog.JAVA, "warmup.done", WarmupRules.summary(calls.stream().map(CompletableFuture::join).toList(), failed.get()), (System.nanoTime() - t0) / 1_000_000));
        } catch (RuntimeException e) {
            ProcessLog.warn(ProcessLog.JAVA, "warmup.skipped", String.valueOf(e.getMessage()));
        }
    }
}
