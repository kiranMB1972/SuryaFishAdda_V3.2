package com.webnine.suryafishadda;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.util.TimeZone;

/** Surya Fish Adda - Kollegala. One Spring Boot app (REST + Camel routes + React pages), port 8093. */
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class SuryaFishAddaApplication {
    public static void main(String[] args) {
        TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata"));
        startupWatch();
        SpringApplication.run(SuryaFishAddaApplication.class, args);
    }

    /**
     * V8.2 start-up watchdog: if the app has not finished starting after FISHADDA_STARTUP_WATCH_SECONDS (default 90), the log shows WHERE the main thread is
     * stuck (top of its stack), every 30 s, until the app is ready. Found on Render (Dec 19 2026): start-up silently stalled after the JPA step.
     */
    private static void startupWatch() {
        int after = 90;
        try { after = Integer.parseInt(System.getenv().getOrDefault("FISHADDA_STARTUP_WATCH_SECONDS", "90")); } catch (NumberFormatException e) { /* default */ }
        final int first = Math.max(1, after);
        Thread t = new Thread(() -> {
            try {
                Thread.sleep(first * 1000L);
                while (!READY) {
                    Thread main = Thread.getAllStackTraces().keySet().stream().filter(x -> "main".equals(x.getName())).findFirst().orElse(null);
                    StringBuilder sb = new StringBuilder("STARTUP-WATCH still starting after ").append(first).append("s+; main thread is in:");
                    if (main != null) java.util.Arrays.stream(main.getStackTrace()).filter(f -> !f.getClassName().startsWith("jdk.internal") && !f.getClassName().startsWith("java.lang.reflect")).limit(14).forEach(f -> sb.append("\n    at ").append(f));
                    System.out.println(sb);
                    Thread.sleep(30_000L);
                }
            } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        }, "startup-watch");
        t.setDaemon(true);
        t.start();
    }

    private static volatile boolean READY = false;

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void ready() { READY = true; }
}
