package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.Booking;
import com.webnine.suryafishadda.domain.BookingStatus;
import com.webnine.suryafishadda.domain.MenuItem;
import com.webnine.suryafishadda.domain.OrderMode;
import com.webnine.suryafishadda.repo.BookingRepository;
import com.webnine.suryafishadda.repo.MenuItemRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Stream;

/**
 * V1.2 "guardian" - watches the day's orders every minute (Camel "watchdog" route) and speaks up early:
 *   kitchen   : confirmed but not started after 15 min, or still cooking after 30 min
 *   payment   : "I have paid by UPI" not verified by the admin after 30 min
 *   delivery  : on the way for more than 45 min
 *   menu      : a dish priced at or below its cost (sells at a loss)
 * Each alert goes ONCE (no nagging) to the admin / kitchen / delivery screens (top-right panel, spoken) and, for the
 * kitchen and delivery alerts, by SMS to the hotel alert number. Pure reads - it never changes an order by itself.
 */
@Service
public class WatchdogService {
    private static final Logger log = LoggerFactory.getLogger(WatchdogService.class);

    public record Alert(String kind, String level, Integer tokenNo, String text) {}

    private final BookingRepository bookings;
    private final MenuItemRepository menu;
    private final Events events;
    private final SmsService sms;
    private final FishAddaProperties props;
    private final Clock clock;
    private final Set<String> alerted = ConcurrentHashMap.newKeySet();
    private volatile LocalDate alertDay;

    public WatchdogService(BookingRepository bookings, MenuItemRepository menu, Events events, SmsService sms, FishAddaProperties props, Clock clock) {
        this.bookings = bookings; this.menu = menu; this.events = events; this.sms = sms; this.props = props; this.clock = clock;
    }

    /** Called every 60 s by Camel: new alerts are published once. */
    public void watch() {
        LocalDate today = BusinessRules.nowIndia(clock).toLocalDate();
        if (!today.equals(alertDay)) { alerted.clear(); alertDay = today; }
        insights().stream()
                .filter(a -> alerted.add(a.kind() + ":" + (a.tokenNo() == null ? a.text() : a.tokenNo())))
                .forEach(this::raise);
    }

    /** Everything that needs attention right now (also shown on Admin > Today > Insights). */
    @Transactional(readOnly = true)
    public List<Alert> insights() {
        LocalDateTime now = BusinessRules.nowIndia(clock);
        List<Booking> open = bookings.findByBusinessDateOrderByTokenNoAsc(now.toLocalDate());
        Stream<Alert> orders = open.stream().flatMap(b -> {
            long mins = Duration.between(b.getUpdatedAt() != null ? b.getUpdatedAt() : b.getBookedAt(), now).toMinutes();
            long age = Duration.between(b.getBookedAt(), now).toMinutes();
            List<Alert> out = new ArrayList<>(2);
            if (b.getStatus() == BookingStatus.CONFIRMED && age >= 15)
                out.add(new Alert("KITCHEN_NOT_STARTED", "warn", b.getTokenNo(), "Token " + b.getTokenNo() + " is waiting " + age + " minutes and cooking has not started."));
            if (b.getStatus() == BookingStatus.PREPARING && mins >= 30)
                out.add(new Alert("KITCHEN_SLOW", "warn", b.getTokenNo(), "Token " + b.getTokenNo() + " has been cooking for " + mins + " minutes."));
            if (b.getStatus() == BookingStatus.OUT_FOR_DELIVERY && b.getMode() == OrderMode.ONLINE && mins >= 45)
                out.add(new Alert("DELIVERY_LATE", "warn", b.getTokenNo(), "Token " + b.getTokenNo() + " has been on the way for " + mins + " minutes."));
            if (b.isPaymentClaimed() && !b.isPaid() && b.getStatus() != BookingStatus.CANCELLED && mins >= 30)
                out.add(new Alert("UPI_NOT_VERIFIED", "info", b.getTokenNo(), "Token " + b.getTokenNo() + ": the customer says paid by UPI " + mins + " minutes ago. Please check the bank and mark it paid."));
            return out.stream();
        });
        Stream<Alert> dishes = menu.findAllByOrderBySortOrderAsc().stream()
                .filter(MenuItem::isAvailable)
                .filter(m -> m.getPrice() != null && m.getCost() != null && m.getPrice().compareTo(m.getCost()) <= 0)
                .map(m -> new Alert("DISH_AT_LOSS", "warn", null, nameEn(m) + " sells at a loss: price Rs." + m.getPrice() + ", cost Rs." + m.getCost() + "."));
        return Stream.concat(orders, dishes).toList();
    }

    private void raise(Alert a) {
        log.warn("Watchdog: {}", a.text());
        events.publish("watch-alert", a, null);
        boolean sendSms = a.kind().startsWith("KITCHEN") || a.kind().equals("DELIVERY_LATE");
        String to = props.sms() == null ? null : BusinessRules.normaliseIndianMobile(props.sms().alertTo());
        if (sendSms && to != null) sms.send(to, props.name() + ": " + a.text());
    }

    private static String nameEn(MenuItem m) {
        String en = m.getNames().get("en");
        return en == null ? m.getCode() : en.split("\\|")[0].trim();
    }
}
