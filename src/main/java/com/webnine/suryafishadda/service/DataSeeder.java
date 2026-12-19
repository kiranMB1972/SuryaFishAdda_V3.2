package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.AppUser;
import com.webnine.suryafishadda.domain.MenuItem;
import com.webnine.suryafishadda.domain.Role;
import com.webnine.suryafishadda.repo.AppUserRepository;
import com.webnine.suryafishadda.repo.MenuItemRepository;
import com.webnine.suryafishadda.voice.MenuCatalog;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Clock;

/** First start only: puts the fish menu and the first admin login into an empty database. Never overwrites the owner's changes. */
@Component
public class DataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private final MenuItemRepository menu;
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final FishAddaProperties props;
    private final TokenService tokens;
    private final MenuService menuService;
    private final Clock clock;

    public DataSeeder(MenuItemRepository menu, AppUserRepository users, PasswordEncoder encoder, FishAddaProperties props,
                      TokenService tokens, MenuService menuService, Clock clock) {
        this.menu = menu; this.users = users; this.encoder = encoder; this.props = props;
        this.tokens = tokens; this.menuService = menuService; this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (menu.count() == 0) {
            for (MenuCatalog.Seed s : MenuCatalog.seeds()) {
                MenuItem m = new MenuItem();
                m.setCode(s.code()); m.setSortOrder(s.sortOrder()); m.setPrice(s.price()); m.setCost(s.cost()); m.setAvailable(true);
                m.setNames(s.names());
                menu.save(m);
            }
            menuService.invalidate();
            log.info("Fish menu created ({} items) - set the real prices on the Admin screen", MenuCatalog.seeds().size());
        }
        else {   // V1.2: databases made by V1.0 / V1.1 get the Spanish / French names (owner's own names are never overwritten)
            int filled = 0;
            for (MenuItem m : menu.findAll()) {
                java.util.Map<String, String> n = m.getNames();
                boolean missing = isBlank(n.get("es")) || isBlank(n.get("fr")) || isBlank(n.get("hi"));
                if (!missing) continue;
                java.util.Map<String, String> add = new java.util.HashMap<>();
                MenuCatalog.withIntl(m.getCode(), add);
                if (isBlank(n.get("es")) && add.containsKey("es")) n.put("es", add.get("es"));
                if (isBlank(n.get("fr")) && add.containsKey("fr")) n.put("fr", add.get("fr"));
                if (isBlank(n.get("hi")) && add.containsKey("hi")) n.put("hi", add.get("hi"));
                m.setNames(n);
                menu.save(m);
                filled++;
            }
            if (filled > 0) { menuService.invalidate(); log.info("Spanish / French / Hindi dish names added to {} menu items", filled); }
        }
        if (users.count() == 0) {
            add("admin", props.seed().adminPassword(), Role.ADMIN, "Hotel admin");
            log.warn("First admin login created: admin - CHANGE THE PASSWORD on the Admin screen");
        }
        tokens.ensure(BusinessRules.nowIndia(clock).toLocalDate());
    }

    private static boolean isBlank(String s) { return s == null || s.isBlank(); }

    private void add(String u, String pw, Role r, String name) {
        AppUser a = new AppUser();
        a.setUsername(u); a.setPasswordHash(encoder.encode(pw)); a.setRole(r); a.setDisplayName(name); a.setActive(true);
        users.save(a);
    }
}
