package com.webnine.suryafishadda.v2.processlog;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Plugs the application's EXISTING log (logging.file.name in application.properties) into the process log. */
@Component
public class ProcessLogBootstrap {
    private static final Logger log = LoggerFactory.getLogger("process");

    private final com.webnine.suryafishadda.v22.runlog.AnomalyFolder anomalies;    // V2.2: Run Anomolies folder (Errors, Exceptions, Warnings, Updates)

    public ProcessLogBootstrap(com.webnine.suryafishadda.v22.runlog.AnomalyFolder anomalies) { this.anomalies = anomalies; }

    @PostConstruct
    void install() {
        ProcessLog.setSink(e -> {
            anomalies.append(e);                                  // V2.2: errors, exceptions, warnings and updates - each in its own file of the Run Anomolies folder
            String line = ProcessLog.line(e);
            switch (e.level()) {
                case ProcessLog.ERROR -> log.error(line);
                case ProcessLog.WARN -> log.warn(line);
                default -> log.info(line);
            }
        });
        ProcessLog.info(ProcessLog.JAVA, "processlog.ready", "R, Kong, Camel, Spring AI and the V2.0 services now write to this log");
    }
}
