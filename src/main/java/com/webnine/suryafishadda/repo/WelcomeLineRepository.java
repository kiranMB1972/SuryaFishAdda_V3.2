package com.webnine.suryafishadda.repo;

import com.webnine.suryafishadda.domain.WelcomeLine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface WelcomeLineRepository extends JpaRepository<WelcomeLine, Long> {
    List<WelcomeLine> findByLangOrderByLineNoAsc(String lang);

    @Modifying
    @Query("delete from WelcomeLine w where w.lang = :lang")
    int deleteByLang(@Param("lang") String lang);
}
