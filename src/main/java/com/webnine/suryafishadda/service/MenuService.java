package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.domain.MenuItem;
import com.webnine.suryafishadda.repo.MenuItemRepository;
import com.webnine.suryafishadda.voice.AiOrderHelper;
import com.webnine.suryafishadda.voice.MenuCatalog;
import com.webnine.suryafishadda.voice.VoiceOrderParser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

/** The menu, shown in the customer's language, plus the voice-order parser built from it (rebuilt when the menu changes). */
@Service
public class MenuService {
    private final MenuItemRepository repo;
    private final AiOrderHelper ai;
    private volatile VoiceOrderParser parser;
    private volatile Map<String, MenuItem> cache;

    public MenuService(MenuItemRepository repo, AiOrderHelper ai) { this.repo = repo; this.ai = ai; }

    public List<Dto.MenuView> list(String lang, boolean onlyAvailable) {
        return items().values().stream()
                .filter(m -> !onlyAvailable || m.isAvailable())
                .map(m -> view(m, lang))
                .sorted(Comparator.comparingInt(Dto.MenuView::sortOrder))
                .toList();
    }

    public static Dto.MenuView view(MenuItem m, String lang) {
        return new Dto.MenuView(m.getCode(), MenuCatalog.displayName(m.getNames(), lang), MenuCatalog.displayName(m.getNames(), "en"),
                m.getNames(), m.getPrice(), m.getCost(), m.isAvailable(), m.getSortOrder());
    }

    /** Voice / typed order text -> menu lines with names and prices. Built-in reader first; Spring AI only if it found nothing. */
    public List<Dto.ParsedLine> parse(String text, String lang) {
        Map<String, MenuItem> items = items();
        List<Dto.OrderLine> lines = new ArrayList<>();
        for (VoiceOrderParser.Line l : parser().parse(text, lang)) lines.add(new Dto.OrderLine(l.code(), l.qty()));
        if (lines.isEmpty() && ai.enabled()) lines = ai.understand(text, lang, items.values());
        List<Dto.ParsedLine> out = new ArrayList<>();
        for (Dto.OrderLine l : lines) {
            MenuItem m = items.get(l.code());
            if (m == null || !m.isAvailable()) continue;
            out.add(new Dto.ParsedLine(m.getCode(), MenuCatalog.displayName(m.getNames(), lang), l.qty(), m.getPrice()));
        }
        return out;
    }

    /** V1.2 "Did you mean...?": up to 3 dishes closest to what was heard (names in the customer's language). */
    public List<Dto.MenuView> suggest(String text, String lang) {
        Map<String, MenuItem> items = items();
        return parser().suggest(text, 3).stream()
                .map(items::get)
                .filter(m -> m != null && m.isAvailable())
                .map(m -> view(m, lang))
                .toList();
    }

    public Optional<MenuItem> find(String code) { return Optional.ofNullable(items().get(code)); }

    @Transactional
    public MenuItem save(Dto.MenuView v) {
        if (v.code() == null || !v.code().matches("[A-Z0-9_]{2,40}")) throw ApiException.bad("BAD_CODE", "Code: capital letters, digits, _ (2-40)");
        if (v.price() == null || v.price().compareTo(BigDecimal.ZERO) <= 0) throw ApiException.bad("BAD_PRICE", "Price must be more than 0");
        MenuItem m = repo.findById(v.code()).orElseGet(MenuItem::new);
        m.setCode(v.code());
        m.setPrice(v.price());
        m.setCost(v.cost() == null ? BigDecimal.ZERO : v.cost());
        m.setAvailable(v.available());
        m.setSortOrder(v.sortOrder());
        m.setNames(v.names());
        if (m.getNames().get("en") == null || m.getNames().get("en").isBlank()) throw ApiException.bad("BAD_NAME", "English name is needed");
        MenuItem saved = repo.save(m);
        invalidate();
        return saved;
    }

    public void invalidate() { cache = null; parser = null; }

    private Map<String, MenuItem> items() {
        Map<String, MenuItem> c = cache;
        if (c == null) {
            c = new LinkedHashMap<>();
            for (MenuItem m : repo.findAllByOrderBySortOrderAsc()) c.put(m.getCode(), m);
            cache = c;
        }
        return c;
    }

    private VoiceOrderParser parser() {
        VoiceOrderParser p = parser;
        if (p == null) {
            List<VoiceOrderParser.MenuAlias> aliases = new ArrayList<>();
            for (MenuItem m : items().values()) if (m.isAvailable()) aliases.addAll(MenuCatalog.aliasesOf(m.getCode(), nonNull(m.getNames())));
            p = new VoiceOrderParser(aliases);
            parser = p;
        }
        return p;
    }

    private static Map<String, String> nonNull(Map<String, String> m) {
        Map<String, String> out = new LinkedHashMap<>();
        m.forEach((k, v) -> { if (v != null && !v.isBlank()) out.put(k, v); });
        return out;
    }
}
