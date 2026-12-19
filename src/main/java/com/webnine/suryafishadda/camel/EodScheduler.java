package com.webnine.suryafishadda.camel;

import com.webnine.suryafishadda.service.ReportService;
import org.apache.camel.ProducerTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** After closing (default 22:15 India time) the day's profit / loss report is made automatically via the Camel "eod" route. */
@Component
public class EodScheduler {
    private final ProducerTemplate producer;
    private final ReportService reports;

    public EodScheduler(ProducerTemplate producer, ReportService reports) { this.producer = producer; this.reports = reports; }

    @Scheduled(cron = "${fishadda.eod.cron}", zone = "Asia/Kolkata")
    public void endOfDay() { producer.sendBody("direct:eod", reports.today()); }
}
