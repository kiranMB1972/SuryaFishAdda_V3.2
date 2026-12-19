package com.webnine.suryafishadda.v2.processlog;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.stream.Collectors;

/** Every 10 minutes one line with the totals of every helper process - a quick health picture when reading a long log. */
@Component
public class ProcessSummary {
    @Scheduled(fixedDelay = 600_000, initialDelay = 600_000)
    public void summary() {
        Map<String, Long> c = ProcessLog.drainCounters();
        ProcessLog.info(ProcessLog.JAVA, "summary.10min", c.isEmpty() ? "no helper process activity" : c.entrySet().stream().map(e -> e.getKey() + "=" + e.getValue()).collect(Collectors.joining(", ")));
    }
}
