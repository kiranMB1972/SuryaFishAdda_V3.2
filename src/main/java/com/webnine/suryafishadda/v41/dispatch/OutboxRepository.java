package com.webnine.suryafishadda.v41.dispatch;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface OutboxRepository extends JpaRepository<OutboxMessage, String> {
    boolean existsByDedupeKey(String key);
    @Query("select m from OutboxMessage m where m.status in ('QUEUED','RETRY') and m.nextAttemptAt <= :now order by m.createdAt asc")
    List<OutboxMessage> due(LocalDateTime now, Pageable page);
    long countByStatus(String status);
    List<OutboxMessage> findTop30ByStatusInOrderByCreatedAtDesc(Collection<String> statuses);
    List<OutboxMessage> findByStatus(String status);
}
