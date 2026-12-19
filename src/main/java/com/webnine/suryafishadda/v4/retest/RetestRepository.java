package com.webnine.suryafishadda.v4.retest;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RetestRepository extends JpaRepository<Retest, String> {
    Optional<Retest> findByBusinessDateAndTokenNo(LocalDate day, Integer tokenNo);
    List<Retest> findByBusinessDateAndState(LocalDate day, String state);
}
