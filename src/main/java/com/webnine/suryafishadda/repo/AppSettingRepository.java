package com.webnine.suryafishadda.repo;

import com.webnine.suryafishadda.domain.AppSetting;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppSettingRepository extends JpaRepository<AppSetting, String> {}
