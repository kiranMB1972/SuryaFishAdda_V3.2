package com.webnine.suryafishadda.repo;

import com.webnine.suryafishadda.domain.PendingOrder;
import com.webnine.suryafishadda.domain.PendingState;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PendingOrderRepository extends JpaRepository<PendingOrder, String> {
    List<PendingOrder> findByStateAndDeadlineBefore(PendingState state, LocalDateTime t);
    List<PendingOrder> findByPhoneAndState(String phone, PendingState state);

    /** Row lock so "customer confirms" and "auto-cancel sweep" can never both win. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PendingOrder p where p.id = :id")
    Optional<PendingOrder> lockById(@Param("id") String id);
}
