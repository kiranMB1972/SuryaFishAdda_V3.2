package com.webnine.suryafishadda.v22.runlog;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.LoggerContext;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import jakarta.annotation.PostConstruct;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

/**
 * V2.2 microservice "run-log": makes the Run Anomolies folder, plugs it into the process log, catches the WARN / ERROR lines of every library,
 * catches uncaught exceptions of any thread, and writes the "update.startup" line once the application is ready. See README.md in this package.
 */
@Configuration
public class RunLogConfig {
    private final AnomalyFolder folder;
    private final String version;

    public RunLogConfig(@Value("${fishadda.runlog.folder:./Run Anomolies}") String dir, @Value("${fishadda.version:2.3}") String version) {
        this.folder = new AnomalyFolder(Path.of(dir));
        this.version = version;
    }

    @Bean
    public AnomalyFolder anomalyFolder() { return folder; }

    @PostConstruct
    void install() {
        folder.init();
        ProcessLog.setTraceSink(text -> folder.appendTrace(ZonedDateTime.now(ZoneId.of("Asia/Kolkata")).format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")), text));
        try {                                                                     // Spring / Hibernate / Camel / Tomcat warnings and errors
            if (LoggerFactory.getILoggerFactory() instanceof LoggerContext ctx) {
                AnomalyAppender a = new AnomalyAppender(folder);
                a.setContext(ctx); a.setName("RUN_ANOMALIES"); a.start();
                ((Logger) LoggerFactory.getLogger(Logger.ROOT_LOGGER_NAME)).addAppender(a);
            }
        } catch (RuntimeException e) {
            ProcessLog.warn(ProcessLog.JAVA, "runlog.spring-catcher", "could not attach the Spring log catcher: " + e.getClass().getSimpleName());
        }
        Thread.UncaughtExceptionHandler old = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, ex) -> {                    // an exception nobody caught, in any thread
            ProcessLog.exception(ProcessLog.JAVA, "uncaught", ex);
            if (old != null) old.uncaughtException(t, ex);
        });
    }

    /** After everything is up (the log sink is installed by then): the start-up update line. */
    @EventListener(ApplicationReadyEvent.class)
    void started() {
        ProcessLog.info(ProcessLog.JAVA, "update.startup", "Surya Fish Adda V" + version + " started; Run Anomolies folder = " + folder.dir().toAbsolutePath().normalize());
    }
}
