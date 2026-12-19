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
        SpringApplication.run(SuryaFishAddaApplication.class, args);
    }
}
