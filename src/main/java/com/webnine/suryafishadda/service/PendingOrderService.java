package com.webnine.suryafishadda.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.*;
import com.webnine.suryafishadda.repo.PendingOrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Customer orders from the phone / web (conditions 4 and 5).
 *  - Customer AT the hotel (GPS within the at-hotel radius)  -> booked at once, token given.
 *  - Customer AWAY from the hotel                              -> the GPS point becomes the delivery address; the customer must
 *    confirm it within N seconds (the screen flashes and speaks the reminder again and again). No answer -> auto-cancelled,
 *    the screen offers a fresh booking. Only a confirmed address gets a token.
 */
@Service
public class PendingOrderService {
    private static final Logger log = LoggerFactory.getLogger(PendingOrderService.class);

    /** phone: needed for delivery (condition 5); optional when the customer is at the hotel. */
    public record OrderRequest(List<Dto.OrderLine> items, String lang, String phone, Double lat, Double lng, Double accuracyMetres,
                               String addressText, String landmark, String customerName, Boolean confirmRepeat) {}

    private static final int MAX_ORDERS_PER_NUMBER_PER_DAY = 10;

    private final PendingOrderRepository repo;
    private final BookingService bookings;
    private final FishAddaProperties props;
    private final Clock clock;
    private final ObjectMapper json;
    private final TransactionTemplate tx;
    private final Events events;
    private final GeoService geo;

    public PendingOrderService(PendingOrderRepository repo, BookingService bookings, FishAddaProperties props, Clock clock,
                               ObjectMapper json, PlatformTransactionManager tm, Events events, GeoService geo) {
        this.repo = repo; this.bookings = bookings; this.props = props; this.clock = clock; this.json = json;
        this.tx = new TransactionTemplate(tm); this.events = events; this.geo = geo;
    }

    public Dto.CustomerOrderResult place(OrderRequest r) {
        bookings.checkOpen();
        List<BookingItem> priced = bookings.price(r.items());
        String phone = null;
        if (r.phone() != null && !r.phone().isBlank()) {
            phone = BusinessRules.normaliseIndianMobile(r.phone());
            if (phone == null) throw ApiException.bad("BAD_PHONE", "Enter a 10-digit Indian mobile number");
            bookings.checkDailyLimit(phone, MAX_ORDERS_PER_NUMBER_PER_DAY);
            if (!Boolean.TRUE.equals(r.confirmRepeat())) bookings.checkRepeat(phone, r.items(), 10);   // V1.2 repeat-order guard
        }
        Double distance = null;
        if (r.lat() != null && r.lng() != null) {
            if (Math.abs(r.lat()) > 90 || Math.abs(r.lng()) > 180) throw ApiException.bad("BAD_LOCATION", "Location is not valid");
            distance = BusinessRules.distanceMetres(props.hotelLat(), props.hotelLng(), r.lat(), r.lng());
            if (distance <= props.atHotelRadiusMetres()) {
                Dto.BookingView v = bookings.create(new BookingService.Draft(OrderMode.AT_HOTEL, r.items(), phone, r.customerName(), r.lang(),
                        null, null, r.lat(), r.lng(), distance, PaymentMethod.CASH, "customer", false));
                return new Dto.CustomerOrderResult("BOOKED", v, null);
            }
            if (distance > props.maxDeliveryKm() * 1000)
                throw new ApiException(HttpStatus.CONFLICT, "OUT_OF_AREA", String.format(Locale.ROOT,
                        "You are %.1f km away - we deliver up to %.0f km from the hotel", distance / 1000, props.maxDeliveryKm()));
        } else if (BookingService.trim(r.addressText(), 500) == null) {
            throw ApiException.bad("ADDRESS_NEEDED", "Allow location, or type your delivery address");
        }
        if (phone == null) throw ApiException.bad("PHONE_NEEDED", "Your mobile number is needed for delivery");
        final String mobile = phone;

        LocalDateTime now = BusinessRules.stamp(clock);
        PendingOrder p = new PendingOrder();
        p.setId(UUID.randomUUID().toString());
        p.setPhone(mobile);
        p.setLang(r.lang());
        p.setItemsJson(write(r.items()));
        p.setLat(r.lat());
        p.setLng(r.lng());
        p.setAccuracyMetres(r.accuracyMetres());
        p.setDistanceMetres(distance);
        String typed = BookingService.trim(r.addressText(), 500);
        // V1.2 non-blocking: the address lookup runs on a virtual thread while the order below is prepared
        java.util.concurrent.CompletableFuture<java.util.Optional<String>> lookup = typed == null && r.lat() != null && r.lng() != null
                ? geo.reverseAsync(r.lat(), r.lng(), r.lang())
                : java.util.concurrent.CompletableFuture.completedFuture(java.util.Optional.empty());
        p.setLandmark(BookingService.trim(r.landmark(), 200));
        p.setCustomerName(BookingService.trim(r.customerName(), 80));
        p.setCreatedAt(now);
        p.setDeadline(now.plusSeconds(Math.max(30, props.addressConfirmSeconds())));
        p.setState(PendingState.AWAITING_ADDRESS);
        p.setAddressText(typed != null ? typed : lookup.join().map(a -> BookingService.trim(a, 500)).orElse(null));   // at most ~6 s, usually far less
        tx.executeWithoutResult(s -> {
            // one waiting order per customer: an older one still waiting is replaced
            for (PendingOrder old : repo.findByPhoneAndState(mobile, PendingState.AWAITING_ADDRESS)) old.setState(PendingState.CANCELLED_BY_CUSTOMER);
            repo.save(p);
        });
        return new Dto.CustomerOrderResult("CONFIRM_ADDRESS", null, view(p, priced));
    }

    public Dto.PendingView get(String id) {
        PendingOrder p = own(repo.findById(id));
        return view(p, safePrice(p));
    }


    /** V4.2: the customer dragged the pin on the confirm map - new point, new distance, new written address (the deadline is not extended). */
    public Dto.PendingView movePin(String id, Double lat, Double lng, Double accuracyMetres) {
        String bad = com.webnine.suryafishadda.v42.locator.PinRules.check(lat, lng);
        if (bad != null) throw ApiException.bad("BAD_LOCATION", bad);
        double distance = BusinessRules.distanceMetres(props.hotelLat(), props.hotelLng(), lat, lng);
        if (distance > props.maxDeliveryKm() * 1000)
            throw new ApiException(HttpStatus.CONFLICT, "OUT_OF_AREA", String.format(Locale.ROOT,
                    "This pin is %.1f km from the hotel - we deliver up to %.0f km", distance / 1000, props.maxDeliveryKm()));
        PendingOrder look = own(repo.findById(id));
        String address = geo.reverse(lat, lng, look.getLang());                      // at most ~6 s; null = keep the old text
        PendingOrder p = Objects.requireNonNull(tx.execute(s -> {
            PendingOrder x = own(repo.lockById(id));
            if (x.getState() != PendingState.AWAITING_ADDRESS) throw new ApiException(HttpStatus.CONFLICT, "NOT_WAITING", "This order is no longer waiting for an address");
            x.setLat(lat); x.setLng(lng); x.setAccuracyMetres(accuracyMetres); x.setDistanceMetres(distance);
            if (address != null) x.setAddressText(BookingService.trim(address, 500));
            return x;
        }));
        return view(p, safePrice(p));
    }

    private record Claim(PendingOrder order, boolean claimedNow) {}

    /** Customer said YES to the delivery address (may also correct the typed address / landmark). */
    public Dto.BookingView confirm(String id, String addressText, String landmark) {
        Claim c = Objects.requireNonNull(tx.execute(s -> {
            PendingOrder p = own(repo.lockById(id));
            if (p.getState() != PendingState.AWAITING_ADDRESS) return new Claim(p, false);
            if (BusinessRules.nowIndia(clock).isAfter(p.getDeadline())) {
                p.setState(PendingState.CANCELLED_NO_RESPONSE);
                return new Claim(p, false);
            }
            if (BookingService.trim(addressText, 500) != null) p.setAddressText(BookingService.trim(addressText, 500));
            if (BookingService.trim(landmark, 200) != null) p.setLandmark(BookingService.trim(landmark, 200));
            p.setState(PendingState.CONFIRMED);       // claimed: the sweep (and a second tap) can no longer touch it
            return new Claim(p, true);
        }));
        PendingOrder claimed = c.order();
        if (!c.claimedNow()) {
            if (claimed.getState() == PendingState.CONFIRMED)
                throw new ApiException(HttpStatus.CONFLICT, "ALREADY_CONFIRMED", "Already confirmed" + (claimed.getTokenNo() == null ? "" : " - token " + claimed.getTokenNo()));
            throw new ApiException(HttpStatus.GONE, "AUTO_CANCELLED", "This booking was cancelled because the address was not confirmed in time. Please book again.");
        }
        try {
            Dto.BookingView v = bookings.create(new BookingService.Draft(OrderMode.ONLINE, read(claimed.getItemsJson()), claimed.getPhone(), claimed.getCustomerName(),
                    claimed.getLang(), claimed.getAddressText(), claimed.getLandmark(), claimed.getLat(), claimed.getLng(),
                    claimed.getDistanceMetres(), PaymentMethod.CASH_ON_DELIVERY, "customer", true));
            tx.executeWithoutResult(s -> repo.findById(id).ifPresent(p -> {
                p.setTokenNo(v.tokenNo());
                p.setBusinessDate(BusinessRules.nowIndia(clock).toLocalDate());
            }));
            return v;
        } catch (RuntimeException e) {
            // booking failed (an item switched off meanwhile ...): hand the order back so the customer can try again
            tx.executeWithoutResult(s -> repo.findById(id).ifPresent(p -> p.setState(PendingState.AWAITING_ADDRESS)));
            throw e;
        }
    }

    /** Customer said NO (wrong address) - cancel; the screen lets them type / pick the right address and book again. */
    public Dto.PendingView reject(String id) {
        PendingOrder p = tx.execute(s -> {
            PendingOrder x = own(repo.lockById(id));
            if (x.getState() == PendingState.AWAITING_ADDRESS) x.setState(PendingState.CANCELLED_BY_CUSTOMER);
            return x;
        });
        return view(Objects.requireNonNull(p), safePrice(p));
    }

    /** V6.0: the customer tapped "No, change it" / is typing the address: pause the countdown (v6/addressedit/AddressEditRules). */
    public Dto.PendingView holdForEditing(String id) {
        PendingOrder p = tx.execute(s -> {
            PendingOrder x = own(repo.lockById(id));
            if (x.getState() == PendingState.AWAITING_ADDRESS)
                x.setDeadline(com.webnine.suryafishadda.v6.addressedit.AddressEditRules.held(BusinessRules.nowIndia(clock), x.getCreatedAt(), x.getDeadline()));
            return x;
        });
        return view(Objects.requireNonNull(p), safePrice(p));
    }

    /** Camel timer (every 5 s): cancel every order whose address was not confirmed in time. */
    public int expireOverdue() {
        List<PendingOrder> expired = tx.execute(s -> {
            List<PendingOrder> list = repo.findByStateAndDeadlineBefore(PendingState.AWAITING_ADDRESS, BusinessRules.nowIndia(clock));
            List<PendingOrder> done = new ArrayList<>();
            for (PendingOrder p : list) {
                PendingOrder locked = repo.lockById(p.getId()).orElse(null);
                if (locked != null && locked.getState() == PendingState.AWAITING_ADDRESS) {
                    locked.setState(PendingState.CANCELLED_NO_RESPONSE);
                    done.add(locked);
                }
            }
            return done;
        });
        if (expired == null) return 0;
        for (PendingOrder p : expired) {
            log.info("Online order {} of {} auto-cancelled: delivery address not confirmed in time", p.getId(), p.getPhone());
            events.publish("pending-cancelled", Map.of("id", p.getId()), p.getPhone());
        }
        return expired.size();
    }

    /** The pending id is a random UUID held only by the customer's phone - it is the customer's "key" (no login). */
    private PendingOrder own(Optional<PendingOrder> found) {
        return found.orElseThrow(() -> ApiException.notFound("NO_ORDER", "Order not found"));
    }

    private List<BookingItem> safePrice(PendingOrder p) {
        try { return bookings.price(read(p.getItemsJson())); } catch (RuntimeException e) { return List.of(); }
    }

    Dto.PendingView view(PendingOrder p, List<BookingItem> priced) {
        BigDecimal itemsTotal = priced.stream().map(BookingItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal delivery = props.deliveryCharge() == null ? BigDecimal.ZERO : props.deliveryCharge();
        long deadlineMs = p.getDeadline().atZone(BusinessRules.INDIA).toInstant().toEpochMilli();
        long left = Math.max(0, (deadlineMs - clock.millis()) / 1000);
        List<Dto.ItemView> items = priced.stream().map(i -> new Dto.ItemView(i.getMenuCode(), i.getNameEn(), i.getQty(), i.getUnitPrice(), i.getLineTotal())).toList();
        return new Dto.PendingView(p.getId(), p.getState().name(), p.getAddressText(), p.getLandmark(), p.getLat(), p.getLng(),
                p.getLat() == null || p.getLng() == null ? null : BusinessRules.mapsLink(p.getLat(), p.getLng()),
                p.getDistanceMetres() == null ? null : Math.round(p.getDistanceMetres() / 100d) / 10d,
                deadlineMs, left, items, itemsTotal, delivery, itemsTotal.add(delivery), p.getTokenNo());
    }

    private String write(List<Dto.OrderLine> lines) {
        try { return json.writeValueAsString(lines); } catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }

    private List<Dto.OrderLine> read(String s) {
        try { return json.readValue(s, new TypeReference<List<Dto.OrderLine>>() {}); } catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }
}
