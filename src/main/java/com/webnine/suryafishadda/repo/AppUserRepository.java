package com.webnine.suryafishadda.repo;

import com.webnine.suryafishadda.domain.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, String> {}
