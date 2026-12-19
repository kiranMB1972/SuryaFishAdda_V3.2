package com.webnine.suryafishadda.v2.processlog;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Kong runs in Docker (optional). Start_Kong.bat copies its output into logs/kong.log; this reads the NEW lines every 5 seconds and writes
 * every one of them into the process log. No Kong, no file: it simply stays quiet and says so once.
 */
@Component
public class KongLogTailer {
    private final LogTail tail;
    private final AtomicBoolean announced = new AtomicBoolean();

    public KongLogTailer(@Value("${fishadda.processlog.kong-file:./logs/kong.log}") String file) { this.tail = new LogTail(Path.of(file)); }

    @Scheduled(fixedDelay = 5000, initialDelay = 7000)
    public void read() {
        var lines = tail.poll();
        if (!lines.isEmpty() && announced.compareAndSet(false, true)) ProcessLog.info(ProcessLog.KONG, "gateway.log-connected", "Kong is running: its requests and errors are logged here");
        for (String l : lines) {
            KongLogParser.parse(l).ifPresentOrElse(
                p -> { ProcessLog.record(ProcessLog.KONG, p.level(), p.action(), p.detail(), -1); ProcessLog.count("kong." + p.action()); },
                () -> ProcessLog.info(ProcessLog.KONG, "gateway.line", l));         // nothing is dropped: an unknown line is logged as it is
        }
    }
}
