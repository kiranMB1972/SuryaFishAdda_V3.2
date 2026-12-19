package com.webnine.suryafishadda.repo;

import com.webnine.suryafishadda.domain.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {
    List<Expense> findByBusinessDateOrderByIdAsc(LocalDate d);
}
