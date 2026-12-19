package com.webnine.suryafishadda.web;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.service.*;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Open to everybody: hotel info, the menu, the voice-order reader. */
@RestController
@RequestMapping("/api")
public class PublicController {
    public record ParseRequest(String text, String lang) {}

    private final FishAddaProperties props;
    private final MenuService menu;
    private final BusinessRules rules;
    private final Clock clock;
    private final WelcomeService welcome;
    private final DbHealthService db;
    private final SocialService social;
    private final com.webnine.suryafishadda.config.AsyncRunner async;

    public PublicController(FishAddaProperties props, MenuService menu, BusinessRules rules, Clock clock, WelcomeService welcome,
                            DbHealthService db, SocialService social, com.webnine.suryafishadda.config.AsyncRunner async) {
        this.props = props; this.menu = menu; this.rules = rules; this.clock = clock; this.welcome = welcome; this.db = db;
        this.social = social; this.async = async;
    }

    @GetMapping("/info")
    public Map<String, Object> info() {
        LocalDateTime now = BusinessRules.nowIndia(clock);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("version", props.version());
        m.put("db", db.status());
        m.put("name", props.name());
        m.put("address", props.address());
        m.put("opens", rules.open().toString());
        m.put("closes", rules.close().toString());
        m.put("openNow", rules.isOpen(now));
        m.put("now", BusinessRules.format(now));
        m.put("nextOpening", BusinessRules.DAY.format(rules.nextOpening(now)) + " " + rules.open());
        m.put("hotelLat", props.hotelLat());
        m.put("hotelLng", props.hotelLng());
        m.put("atHotelRadiusMetres", props.atHotelRadiusMetres());
        m.put("maxDeliveryKm", props.maxDeliveryKm());
        m.put("addressConfirmSeconds", props.addressConfirmSeconds());
        m.put("deliveryCharge", props.deliveryCharge());
        m.put("upiPayees", props.upi() == null ? java.util.List.of() : props.upi().active());
        m.put("razorpayEnabled", props.razorpay() != null && props.razorpay().ready());
        m.put("razorpayTestMode", props.razorpay() != null && props.razorpay().testMode());
        m.put("upiTestMode", props.upi() != null && props.upi().testMode());
        return m;
    }

    /** V1.2: "Did you mean...?" dishes when the voice reader found none. */
    @PostMapping("/voice/suggest")
    public List<Dto.MenuView> suggest(@RequestBody ParseRequest r) {
        if (r.text() == null || r.text().length() > 500) return List.of();
        return menu.suggest(r.text(), r.lang());
    }

    /** V1.2: the welcome speech in the chosen language (the admin's own lines, or the default). */
    @GetMapping("/welcome")
    public WelcomeService.Welcome welcome(@RequestParam(defaultValue = "en") String lang) { return welcome.get(lang); }

    /** V1.2: share message (in the language) + hotel social handles + auto-close minutes. */
    @GetMapping("/social")
    public Map<String, Object> social(@RequestParam(defaultValue = "en") String lang) { return social.forLang(lang); }

    @GetMapping("/menu")
    public List<Dto.MenuView> menu(@RequestParam(defaultValue = "en") String lang) {
        return menu.list(lang, true);
    }

    /** V1.2: async - the built-in reader answers at once; the optional Spring AI fallback runs on a virtual thread. */
    @PostMapping("/voice/parse")
    public java.util.concurrent.CompletableFuture<List<Dto.ParsedLine>> parse(@RequestBody ParseRequest r) {
        if (r.text() == null || r.text().length() > 500) throw ApiException.bad("BAD_TEXT", "Say the order again");
        return async.supply(() -> menu.parse(r.text(), r.lang()));
    }
}
