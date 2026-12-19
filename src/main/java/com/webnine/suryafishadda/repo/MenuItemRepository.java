package com.webnine.suryafishadda.repo;

import com.webnine.suryafishadda.domain.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MenuItemRepository extends JpaRepository<MenuItem, String> {
    List<MenuItem> findAllByOrderBySortOrderAsc();
}
