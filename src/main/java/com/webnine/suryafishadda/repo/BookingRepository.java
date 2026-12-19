package com.webnine.suryafishadda.repo;

import com.webnine.suryafishadda.domain.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, BookingId> {
    List<Booking> findByBusinessDateOrderByTokenNoAsc(LocalDate day);
    Optional<Booking> findByBusinessDateAndTokenNo(LocalDate day, Integer tokenNo);
    List<Booking> findByPhoneAndBusinessDateOrderByTokenNoDesc(String phone, LocalDate day);
    Optional<Booking> findByCustomerKey(String key);
    List<Booking> findByCustomerKeyIn(Collection<String> keys);
    long countByPhoneAndBusinessDate(String phone, LocalDate day);
    List<Booking> findByBusinessDateAndModeAndStatusInOrderByTokenNoAsc(LocalDate day, OrderMode mode, Collection<BookingStatus> statuses);
}
