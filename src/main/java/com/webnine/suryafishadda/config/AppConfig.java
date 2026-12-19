package com.webnine.suryafishadda.config;

import com.webnine.suryafishadda.service.BusinessRules;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;

/** Shared beans (kept apart from WebConfig so there is no circular wiring). */
@Configuration
public class AppConfig {
    @Bean public Clock clock() { return Clock.system(BusinessRules.INDIA); }
    @Bean public BusinessRules businessRules(FishAddaProperties p) { return new BusinessRules(p.opens(), p.closes()); }
    @Bean public PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
}
