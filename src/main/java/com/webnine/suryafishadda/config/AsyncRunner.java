package com.webnine.suryafishadda.config;

import org.springframework.beans.factory.DisposableBean;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.*;
import java.util.function.Supplier;

/**
 * V1.2 - the app's async engine: Java 21 VIRTUAL threads behind CompletableFuture.
 * A virtual thread costs almost nothing while it waits (database, Google, Razorpay, Twilio, R), so slow outside calls
 * run in parallel with the order's own work and never hold a real thread. Not registered as an Executor bean on
 * purpose, so Spring Boot keeps its own (virtual-thread) task executor for web requests and @Scheduled jobs.
 */
@Component
public class AsyncRunner implements DisposableBean {
    private final ExecutorService exec = Executors.newVirtualThreadPerTaskExecutor();

    public <T> CompletableFuture<T> supply(Supplier<T> work) { return CompletableFuture.supplyAsync(work, exec); }

    public CompletableFuture<Void> run(Runnable work) { return CompletableFuture.runAsync(work, exec); }

    /** Same as supply, but gives {@code fallback} instead of waiting longer than {@code limit}. */
    public <T> CompletableFuture<T> supply(Supplier<T> work, Duration limit, T fallback) {
        return supply(work).completeOnTimeout(fallback, limit.toMillis(), TimeUnit.MILLISECONDS).exceptionally(e -> fallback);
    }

    public Executor executor() { return exec; }

    @Override public void destroy() { exec.shutdown(); }
}
