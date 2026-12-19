package com.webnine.suryafishadda.web;

import com.webnine.suryafishadda.domain.AppUser;
import com.webnine.suryafishadda.domain.Expense;
import com.webnine.suryafishadda.domain.Role;
import com.webnine.suryafishadda.repo.AppUserRepository;
import com.webnine.suryafishadda.repo.ExpenseRepository;
import com.webnine.suryafishadda.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.apache.camel.ProducerTemplate;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Owner / Admin: menu, staff logins, expenses, end-of-day profit / loss. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    public record UserView(String username, String role, String displayName, String phone, boolean active) {}
    public record UserSave(String username, String password, Role role, String displayName, String phone, Boolean active) {}
    public record ExpenseSave(LocalDate date, String category, BigDecimal amount, String note) {}

    private final MenuService menu;
    private final AppUserRepository users;
    private final ExpenseRepository expenses;
    private final ReportService reports;
    private final PasswordEncoder encoder;
    private final ProducerTemplate producer;
    private final Clock clock;
    private final WelcomeService welcome;
    private final SocialService social;
    private final com.webnine.suryafishadda.config.AsyncRunner async;
    private final WatchdogService watchdog;

    public AdminController(MenuService menu, AppUserRepository users, ExpenseRepository expenses, ReportService reports,
                           PasswordEncoder encoder, ProducerTemplate producer, Clock clock, WelcomeService welcome, SocialService social,
                           com.webnine.suryafishadda.config.AsyncRunner async, WatchdogService watchdog) {
        this.menu = menu; this.users = users; this.expenses = expenses; this.reports = reports;
        this.encoder = encoder; this.producer = producer; this.clock = clock; this.welcome = welcome; this.social = social;
        this.async = async; this.watchdog = watchdog;
    }

    // ---- welcome speech (V1.2) ----
    public record WelcomeSave(String lang, List<String> lines) {}

    @GetMapping("/welcome")
    public WelcomeService.Welcome welcome(@RequestParam(defaultValue = "en") String lang) { return welcome.get(lang); }

    @PostMapping("/welcome")
    public WelcomeService.Welcome saveWelcome(@RequestBody WelcomeSave r, HttpServletRequest req) {
        return welcome.save(r.lang(), r.lines(), ((AuthService.Session) req.getAttribute(AuthInterceptor.SESSION)).username());
    }

    @DeleteMapping("/welcome")
    public WelcomeService.Welcome resetWelcome(@RequestParam String lang) { return welcome.reset(lang); }

    // ---- guardian insights (V1.2) ----
    @GetMapping("/insights")
    public List<WatchdogService.Alert> insights() { return watchdog.insights(); }

    // ---- share & social settings (V1.2) ----
    @GetMapping("/settings")
    public Map<String, String> settings() { return social.all(); }

    @PostMapping("/settings")
    public Map<String, String> saveSettings(@RequestBody Map<String, String> values, HttpServletRequest req) {
        return social.save(values, ((AuthService.Session) req.getAttribute(AuthInterceptor.SESSION)).username());
    }

    // ---- menu ----
    @GetMapping("/menu")
    public List<Dto.MenuView> menu() { return menu.list("en", false); }

    @PostMapping("/menu")
    public Dto.MenuView saveMenu(@RequestBody Dto.MenuView v) { return MenuService.view(menu.save(v), "en"); }

    // ---- staff logins ----
    @GetMapping("/users")
    public List<UserView> users() {
        return users.findAll().stream().map(u -> new UserView(u.getUsername(), u.getRole().name(), u.getDisplayName(), u.getPhone(), u.isActive())).toList();
    }

    @PostMapping("/users")
    public UserView saveUser(@RequestBody UserSave r, HttpServletRequest req) {
        if (r.username() == null || !r.username().trim().toLowerCase().matches("[a-z0-9_.]{3,40}"))
            throw ApiException.bad("BAD_USER", "User name: 3-40 letters / digits");
        Role role = r.role() == null ? Role.ADMIN : r.role();
        String name = r.username().trim().toLowerCase();
        AppUser u = users.findById(name).orElse(null);
        boolean isNew = u == null;
        if (isNew) { u = new AppUser(); u.setUsername(name); }
        if (r.password() != null && !r.password().isBlank()) {
            if (r.password().length() < 6) throw ApiException.bad("WEAK_PASSWORD", "Password: at least 6 characters");
            u.setPasswordHash(encoder.encode(r.password()));
        } else if (isNew) throw ApiException.bad("WEAK_PASSWORD", "A new login needs a password");
        AuthService.Session me = (AuthService.Session) req.getAttribute(AuthInterceptor.SESSION);
        if (name.equals(me.username()) && Boolean.FALSE.equals(r.active()))
            throw ApiException.bad("SELF_LOCK", "You cannot switch off your own login");
        u.setRole(role);
        u.setDisplayName(r.displayName());
        u.setPhone(r.phone() == null || r.phone().isBlank() ? null : BusinessRules.normaliseIndianMobile(r.phone()));
        if (r.active() != null) u.setActive(r.active());
        users.save(u);
        return new UserView(u.getUsername(), u.getRole().name(), u.getDisplayName(), u.getPhone(), u.isActive());
    }

    // ---- expenses ----
    @GetMapping("/expenses")
    public List<Expense> expenses(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return expenses.findByBusinessDateOrderByIdAsc(date != null ? date : reports.today());
    }

    @PostMapping("/expenses")
    public Expense addExpense(@RequestBody ExpenseSave r, HttpServletRequest req) {
        if (r.amount() == null || r.amount().signum() <= 0) throw ApiException.bad("BAD_AMOUNT", "Amount must be more than 0");
        if (r.category() == null || r.category().isBlank()) throw ApiException.bad("BAD_CATEGORY", "Choose a category");
        Expense e = new Expense();
        e.setBusinessDate(r.date() != null ? r.date() : reports.today());
        e.setCategory(r.category().trim().length() > 40 ? r.category().trim().substring(0, 40) : r.category().trim());
        e.setAmount(r.amount());
        e.setNote(r.note() == null ? null : (r.note().length() > 200 ? r.note().substring(0, 200) : r.note()));
        e.setCreatedBy(((AuthService.Session) req.getAttribute(AuthInterceptor.SESSION)).username());
        e.setCreatedAt(BusinessRules.stamp(clock));
        return expenses.save(e);
    }

    @DeleteMapping("/expenses/{id}")
    public Map<String, Object> deleteExpense(@PathVariable Long id) {
        expenses.deleteById(id);
        return Map.of("ok", true);
    }

    // ---- end of day ----
    @GetMapping("/reports/eod")
    public ReportService.Eod eod(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return reports.eod(date != null ? date : reports.today());
    }

    /** V1.2: async - R may take a while; the request thread is released and the answer comes when the report is ready. */
    @PostMapping("/reports/eod/run")
    public java.util.concurrent.CompletableFuture<ReportService.RunResult> runEod(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        LocalDate day = date != null ? date : reports.today();
        return async.supply(() -> producer.requestBody("direct:eod", day, ReportService.RunResult.class));
    }

    @GetMapping("/reports/file")
    public ResponseEntity<Resource> file(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, @RequestParam String name) {
        Path p = reports.reportFile(date, name);
        MediaType type = name.endsWith(".html") ? MediaType.TEXT_HTML : name.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.parseMediaType("text/csv");
        return ResponseEntity.ok().contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, (name.endsWith(".csv") ? "attachment" : "inline") + "; filename=\"" + date + "_" + name + "\"")
                .body(new FileSystemResource(p));
    }
}
