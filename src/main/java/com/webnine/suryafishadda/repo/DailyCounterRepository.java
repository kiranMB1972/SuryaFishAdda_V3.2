package com.webnine.suryafishadda.repo;

import com.webnine.suryafishadda.domain.DailyCounter;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface DailyCounterRepository extends JpaRepository<DailyCounter, LocalDate> {
    /** SELECT ... FOR UPDATE: only one booking at a time can take the next token of the day. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from DailyCounter c where c.businessDate = :d")
    Optional<DailyCounter> lockByDate(@Param("d") LocalDate d);
}
