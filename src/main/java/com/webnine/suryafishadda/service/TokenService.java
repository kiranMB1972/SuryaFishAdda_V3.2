package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.domain.DailyCounter;
import com.webnine.suryafishadda.repo.DailyCounterRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Token numbers: 1, 2, 3 ... for each business date, never repeated (condition 3).
 * Must run inside the booking's own transaction: the counter row stays locked until the booking row is saved,
 * so two orders arriving in the same millisecond still get different tokens. The UNIQUE(business_date, token_no)
 * key on the booking table is the second, database-level guard.
 */
@Service
public class TokenService {
    private final DailyCounterRepository counters;

    public TokenService(DailyCounterRepository counters) { this.counters = counters; }

    @Transactional(propagation = Propagation.MANDATORY)
    public int next(LocalDate day) {
        DailyCounter c = counters.lockByDate(day).orElse(null);
        if (c == null) {
            counters.saveAndFlush(new DailyCounter(day));      // a racing insert fails on the primary key -> the caller retries
            c = counters.lockByDate(day).orElseThrow();
        }
        c.setLastToken(c.getLastToken() + 1);
        return c.getLastToken();
    }

    /** Creates the counter row of a date in advance (fewer first-order races in the morning). Own short transaction (repository). */
    public void ensure(LocalDate day) {
        if (counters.findById(day).isEmpty()) {
            try { counters.saveAndFlush(new DailyCounter(day)); } catch (RuntimeException ignored) { /* created by someone else */ }
        }
    }
}
