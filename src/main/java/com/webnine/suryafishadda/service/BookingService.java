package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.*;
import com.webnine.suryafishadda.repo.BookingRepository;
import jakarta.persistence.EntityManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/** Confirmed bookings: create (with the day's next token), list, change status. */
@Service
public class BookingService {
    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private static final int MAX_LINES = 30;

    /** Everything needed to create a booking. */
    public record Draft(OrderMode mode, List<Dto.OrderLine> lines, String phone, String customerName, String lang,
                        String addressText, String landmark, Double lat, Double lng, Double distanceMetres,
                        PaymentMethod payment, String createdBy, boolean skipHoursCheck) {}

    private final BookingRepository bookings;
    private final TokenService tokens;
    private final MenuService menu;
    private final BusinessRules rules;
    private final FishAddaProperties props;
    private final Clock clock;
    private final EntityManager em;
    private final TransactionTemplate tx;
    private final Events events;

    public BookingService(BookingRepository bookings, TokenService tokens, MenuService menu, BusinessRules rules,
                          FishAddaProperties props, Clock clock, EntityManager em, PlatformTransactionManager tm, Events events) {
        this.bookings = bookings; this.tokens = tokens; this.menu = menu; this.rules = rules;
        this.props = props; this.clock = clock; this.em = em; this.tx = new TransactionTemplate(tm); this.events = events;
    }

    /** Creates a confirmed booking with a fresh token. Retries a few times if two orders collide on the counter. */
    public Dto.BookingView create(Draft d) {
        if (!d.skipHoursCheck()) checkOpen();
        List<BookingItem> priced = price(d.lines());           // validate before touching the counter
        for (int attempt = 1; ; attempt++) {
            try {
                Booking b = tx.execute(s -> createOnce(d, priced));
                Dto.BookingView v = view(Objects.requireNonNull(b));
                events.publish("booking-created", v, v.phone());
                log.info("Token {} confirmed ({} {}) total {}", v.tokenNo(), v.mode(), v.bookedAt(), v.grandTotal());
                return v;
            } catch (DataIntegrityViolationException | PessimisticLockingFailureException
                     | jakarta.persistence.PersistenceException e) {      // em.flush() errors are not translated by Spring
                if (attempt >= 6) {
                    log.warn("booking failed after {} tries: {}", attempt, e.toString());
                    throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "BUSY", "Too many orders at this moment - please try again");
                }
                log.debug("token collision, retry {}", attempt);
                try { Thread.sleep(15L * attempt); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
            }
        }
    }

    private Booking createOnce(Draft d, List<BookingItem> priced) {
        LocalDateTime now = BusinessRules.stamp(clock);
        LocalDate day = now.toLocalDate();
        int token = tokens.next(day);

        Booking b = new Booking();
        b.setTokenNo(token);
        b.setBookedAt(now);
        b.setBusinessDate(day);
        b.setMode(d.mode());
        b.setStatus(BookingStatus.CONFIRMED);
        b.setPaymentMethod(d.payment() != null ? d.payment() : (d.mode() == OrderMode.ONLINE ? PaymentMethod.CASH_ON_DELIVERY : PaymentMethod.CASH));
        b.setPhone(d.phone());
        b.setCustomerName(trim(d.customerName(), 80));
        b.setLang(d.lang());
        b.setAddressText(trim(d.addressText(), 500));
        b.setLandmark(trim(d.landmark(), 200));
        b.setLat(d.lat());
        b.setLng(d.lng());
        b.setDistanceMetres(d.distanceMetres());
        if (d.lat() != null && d.lng() != null) b.setMapsLink(BusinessRules.mapsLink(d.lat(), d.lng()));
        BigDecimal itemsTotal = BigDecimal.ZERO;
        for (BookingItem src : priced) {
            BookingItem i = new BookingItem();
            i.setMenuCode(src.getMenuCode()); i.setNameEn(src.getNameEn()); i.setQty(src.getQty());
            i.setUnitPrice(src.getUnitPrice()); i.setUnitCost(src.getUnitCost()); i.setLineTotal(src.getLineTotal());
            b.addItem(i);
            itemsTotal = itemsTotal.add(i.getLineTotal());
        }
        BigDecimal delivery = d.mode() == OrderMode.ONLINE && props.deliveryCharge() != null ? props.deliveryCharge() : BigDecimal.ZERO;
        b.setItemsTotal(itemsTotal);
        b.setDeliveryCharge(delivery);
        b.setGrandTotal(itemsTotal.add(delivery));
        b.setCreatedBy(d.createdBy());
        b.setCustomerKey(UUID.randomUUID().toString());
        b.setUpdatedAt(now);
        em.persist(b);
        em.flush();
        return b;
    }

    /** Checks menu codes, availability and quantities; returns priced (unsaved) lines. Same code twice is merged. */
    public List<BookingItem> price(List<Dto.OrderLine> lines) {
        if (lines == null || lines.isEmpty()) throw ApiException.bad("EMPTY_ORDER", "Please choose at least one menu item");
        LinkedHashMap<String, Integer> merged = new LinkedHashMap<>();
        for (Dto.OrderLine l : lines) {
            if (l == null || l.code() == null) continue;
            if (!com.webnine.suryafishadda.v21.bulkpay.BulkRules.qtyAllowed(l.qty()))          // V2.1: bulk orders up to 500 (was 50)
                throw ApiException.bad("BAD_QTY", "Quantity must be 1 to " + com.webnine.suryafishadda.v21.bulkpay.BulkRules.MAX_QTY);
            merged.merge(l.code(), l.qty(), Integer::sum);
        }
        if (merged.isEmpty()) throw ApiException.bad("EMPTY_ORDER", "Please choose at least one menu item");
        if (merged.size() > MAX_LINES) throw ApiException.bad("TOO_MANY_LINES", "Too many different items in one order");
        List<BookingItem> out = new ArrayList<>();
        merged.forEach((code, qty) -> {
            MenuItem m = menu.find(code).orElseThrow(() -> ApiException.bad("UNKNOWN_ITEM", "Not on the menu: " + code));
            if (!m.isAvailable()) throw ApiException.bad("NOT_AVAILABLE", m.getNames().get("en").split("\\|")[0] + " is not available now");
            int q = Math.min(qty, com.webnine.suryafishadda.v21.bulkpay.BulkRules.MAX_QTY);   // V2.1
            BookingItem i = new BookingItem();
            i.setMenuCode(code);
            i.setNameEn(m.getNames().get("en").split("\\|")[0].trim());
            i.setQty(q);
            i.setUnitPrice(m.getPrice());
            i.setUnitCost(m.getCost());
            i.setLineTotal(m.getPrice().multiply(BigDecimal.valueOf(q)));
            out.add(i);
        });
        return out;
    }

    public void checkOpen() {
        LocalDateTime now = BusinessRules.nowIndia(clock);
        if (!rules.isOpen(now))
            throw new ApiException(HttpStatus.CONFLICT, "CLOSED", "Surya Fish Adda takes orders from " + rules.open() + " to " + rules.close()
                    + ". Next opening: " + BusinessRules.DAY.format(rules.nextOpening(now)) + " " + rules.open());
    }

    @Transactional(readOnly = true)
    public List<Dto.BookingView> forDay(LocalDate day) {
        return bookings.findByBusinessDateOrderByTokenNoAsc(day).stream().map(BookingService::view).toList();
    }

    @Transactional(readOnly = true)
    public List<Dto.BookingView> forCustomerToday(String phone) {
        return bookings.findByPhoneAndBusinessDateOrderByTokenNoDesc(phone, BusinessRules.nowIndia(clock).toLocalDate())
                .stream().map(BookingService::view).toList();
    }

    @Transactional(readOnly = true)
    public List<Dto.BookingView> deliveriesToday() {
        return bookings.findByBusinessDateAndModeAndStatusInOrderByTokenNoAsc(BusinessRules.nowIndia(clock).toLocalDate(), OrderMode.ONLINE,
                List.of(BookingStatus.CONFIRMED, BookingStatus.PREPARING, BookingStatus.READY, BookingStatus.OUT_FOR_DELIVERY))
                .stream().map(BookingService::view).toList();
    }

    /** Status change with role rules: kitchen cooks, counter serves/cancels, delivery delivers, admin can do all. */
    @Transactional
    public Dto.BookingView changeStatus(LocalDate day, int token, BookingStatus to, Role role) {
        Booking b = bookings.findByBusinessDateAndTokenNo(day, token)
                .orElseThrow(() -> ApiException.notFound("NO_BOOKING", "No token " + token + " on " + BusinessRules.DAY.format(day)));
        if (com.webnine.suryafishadda.v21.bulkpay.BulkRules.blocksStatus(                    // V2.1: a bulk order is paid FIRST
                com.webnine.suryafishadda.v21.bulkpay.BulkRules.totalQty(b.getItems().stream().map(BookingItem::getQty).toList()), b.isPaid(), to.name()))
            throw new ApiException(HttpStatus.CONFLICT, "BULK_UNPAID", "Token " + token + " is a BULK order - confirm the payment first");
        if (!allowed(b, to, role))
            throw new ApiException(HttpStatus.CONFLICT, "BAD_STATUS", "Token " + token + ": " + b.getStatus() + " -> " + to + " is not allowed for " + role);
        b.setStatus(to);
        b.setUpdatedAt(BusinessRules.stamp(clock));
        if (to == BookingStatus.DELIVERED || to == BookingStatus.SERVED) b.setPaid(true);
        Dto.BookingView v = view(b);
        events.publish("booking-status", v, v.phone());
        return v;
    }

    @Transactional
    public Dto.BookingView markPaid(LocalDate day, int token, PaymentMethod method) {
        Booking b = bookings.findByBusinessDateAndTokenNo(day, token)
                .orElseThrow(() -> ApiException.notFound("NO_BOOKING", "No token " + token));
        b.setPaid(true);
        if (method != null) b.setPaymentMethod(method);
        b.setUpdatedAt(BusinessRules.stamp(clock));
        Dto.BookingView v = view(b);
        events.publish("booking-status", v, v.phone());
        events.publish("payment-confirmed", v, v.phone());         // V2.1: payment success SMS (v21.bulkpay)
        return v;
    }

    /**
     * Status rules. Only the admin logs in (customers need no login), so the admin may move a booking anywhere,
     * except that a finished booking (served / delivered / cancelled) can only be re-opened on purpose and
     * at-hotel food is SERVED while online food is DELIVERED.
     */
    static boolean allowed(Booking b, BookingStatus to, Role role) {
        if (role != Role.ADMIN || b.getStatus() == to) return false;
        boolean online = b.getMode() == OrderMode.ONLINE;
        if (online && to == BookingStatus.SERVED) return false;
        if (!online && (to == BookingStatus.OUT_FOR_DELIVERY || to == BookingStatus.DELIVERED)) return false;
        return true;
    }

    // ---- customer side (no login: the random customer key on the phone identifies the booking) ----

    @Transactional(readOnly = true)
    public List<Dto.BookingView> forKeys(Collection<String> keys) {
        if (keys == null || keys.isEmpty()) return List.of();
        return bookings.findByCustomerKeyIn(keys.stream().limit(20).toList()).stream()
                .sorted(Comparator.comparing(Booking::getBookedAt).reversed()).map(BookingService::view).toList();
    }

    /** Customer says "I have paid by UPI" - the admin checks the bank app and then marks it paid. */
    @Transactional
    public Dto.BookingView claimUpi(String key, String upiRef, String payee) {
        Booking b = bookings.findByCustomerKey(key).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
        if (b.getStatus() == BookingStatus.CANCELLED) throw ApiException.bad("CANCELLED", "This order was cancelled");
        b.setPaymentMethod(PaymentMethod.UPI);
        b.setPaymentClaimed(true);
        b.setUpiRef(trim(upiRef == null ? null : upiRef.replaceAll("[^A-Za-z0-9]", ""), 40));
        b.setUpiPayee(trim(payee, 40));
        b.setUpdatedAt(BusinessRules.stamp(clock));
        Dto.BookingView v = view(b);
        events.publish("upi-claimed", v, null);
        return v;
    }

    /**
     * V1.2 repeat-order guard: the same mobile number ordering the SAME dishes and quantities within {@code minutes}
     * is asked to confirm (REPEAT_ORDER) - a double tap or a nervous second try must not cook two meals.
     */
    @Transactional(readOnly = true)
    public void checkRepeat(String phone, List<Dto.OrderLine> lines, int minutes) {
        if (phone == null || lines == null) return;
        Map<String, Integer> wanted = lines.stream().filter(l -> l != null && l.code() != null)
                .collect(java.util.stream.Collectors.toMap(Dto.OrderLine::code, Dto.OrderLine::qty, Integer::sum, TreeMap::new));
        LocalDateTime since = BusinessRules.nowIndia(clock).minusMinutes(minutes);
        bookings.findByPhoneAndBusinessDateOrderByTokenNoDesc(phone, since.toLocalDate()).stream()
                .filter(b -> b.getStatus() != BookingStatus.CANCELLED && b.getBookedAt().isAfter(since))
                .filter(b -> b.getItems().stream().collect(java.util.stream.Collectors.toMap(BookingItem::getMenuCode, BookingItem::getQty, Integer::sum, TreeMap::new)).equals(wanted))
                .findFirst()
                .ifPresent(b -> { throw new ApiException(HttpStatus.CONFLICT, "REPEAT_ORDER", String.valueOf(b.getTokenNo())); });
    }

    /** A light guard against prank orders (no login): at most this many bookings per mobile number per day. */
    public void checkDailyLimit(String phone, int max) {
        if (phone != null && bookings.countByPhoneAndBusinessDate(phone, BusinessRules.nowIndia(clock).toLocalDate()) >= max)
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_ORDERS", "Too many orders today from this number - please call the hotel");
    }

    public static Dto.BookingView view(Booking b) {
        List<Dto.ItemView> items = b.getItems().stream()
                .map(i -> new Dto.ItemView(i.getMenuCode(), i.getNameEn(), i.getQty(), i.getUnitPrice(), i.getLineTotal())).toList();
        return new Dto.BookingView(b.getTokenNo(), BusinessRules.format(b.getBookedAt()), BusinessRules.DAY.format(b.getBusinessDate()),
                b.getMode().name(), b.getStatus().name(), b.getPhone(), b.getCustomerName(), b.getLang(), b.getAddressText(), b.getLandmark(),
                b.getLat(), b.getLng(), b.getMapsLink(), b.getDistanceMetres() == null ? null : Math.round(b.getDistanceMetres() / 100d) / 10d,
                items, b.getItemsTotal(), b.getDeliveryCharge(), b.getGrandTotal(),
                b.getPaymentMethod() == null ? null : b.getPaymentMethod().name(), b.isPaid(), b.isPaymentClaimed(),
                b.getUpiRef(), b.getUpiPayee(), b.getCustomerKey());
    }

    static String trim(String s, int max) {
        if (s == null) return null;
        String t = s.strip();
        return t.isEmpty() ? null : (t.length() > max ? t.substring(0, max) : t);
    }
}
