package com.webnine.suryafishadda.v42.doorstep;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.AppSetting;
import com.webnine.suryafishadda.domain.Booking;
import com.webnine.suryafishadda.domain.BookingStatus;
import com.webnine.suryafishadda.domain.OrderMode;
import com.webnine.suryafishadda.repo.AppSettingRepository;
import com.webnine.suryafishadda.repo.BookingRepository;
import com.webnine.suryafishadda.service.*;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import com.webnine.suryafishadda.v42.locator.PinRules;
import com.webnine.suryafishadda.v4.bill.BillRules;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.*;

/**
 * V4.2.2 microservice: right after a delivery order is PAID the customer is asked (SMS link + a button on the token card) to confirm the
 * exact door on a map; the answer fixes the order's location and flashes on the hotel's screen. Hooked in by one line (NotificationService).
 * State lives in app_setting (key doorstep.<customerKey>) - no new table.
 */
@Service
public class DoorstepService {
    private final BookingRepository bookings;
    private final AppSettingRepository settings;
    private final SmsService sms;
    private final GeoService geo;
    private final Events events;
    private final FishAddaProperties props;
    private final Clock clock;
    private final String publicUrl;

    public DoorstepService(BookingRepository bookings, AppSettingRepository settings, SmsService sms, GeoService geo, Events events,
                           FishAddaProperties props, Clock clock, @Value("${fishadda.public-url:}") String publicUrl) {
        this.bookings = bookings; this.settings = settings; this.sms = sms; this.geo = geo; this.events = events; this.props = props; this.clock = clock;
        this.publicUrl = BillRules.cleanBase(publicUrl);
    }

    /** From the Camel notify route. Never throws. */
    public void onEvent(Dto.Event ev) {
        try {
            if (ev == null || !(ev.data() instanceof Dto.BookingView b)) return;
            if (!("booking-paid".equals(ev.type()) || "payment-confirmed".equals(ev.type())) || !"ONLINE".equals(b.mode())) return;
            if (DoorstepRules.decode(read(b.customerKey())) != null) return;                          // already asked / answered
            double lat = b.lat() == null ? 0 : b.lat(), lng = b.lng() == null ? 0 : b.lng();
            write(b.customerKey(), new DoorstepRules.Fix(DoorstepRules.REQUESTED, lat, lng, 0, clock.millis(), 0));
            ProcessLog.info(ProcessLog.JAVA, "doorstep.ask", "token " + b.tokenNo() + " paid - door-step confirmation requested");
            if (!publicUrl.isEmpty()) sms.send(b.phone(), DoorstepRules.requestSms(props.name(), b.tokenNo(), publicUrl, b.customerKey()));
            else ProcessLog.info(ProcessLog.JAVA, "doorstep.sms", "no public address set (FISHADDA_PUBLIC_URL / Render) - the token-card button is used instead");
        } catch (RuntimeException e) {
            ProcessLog.error(ProcessLog.JAVA, "doorstep.ask", "not requested: " + e.getMessage());
        }
    }

    /** What the customer's confirm page needs. */
    @Transactional(readOnly = true)
    public Map<String, Object> view(String key) {
        Booking b = find(key);
        DoorstepRules.Fix f = DoorstepRules.decode(read(key));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("tokenNo", b.getTokenNo()); m.put("state", f == null ? "NONE" : f.state()); m.put("lat", b.getLat()); m.put("lng", b.getLng());
        m.put("addressText", b.getAddressText()); m.put("landmark", b.getLandmark()); m.put("paid", b.isPaid()); m.put("maxKm", props.maxDeliveryKm());
        m.put("hotelLat", props.hotelLat()); m.put("hotelLng", props.hotelLng());
        return m;
    }

    @Transactional
    public Map<String, Object> confirm(String key, Double lat, Double lng, Double acc, String addressText, String landmark) {
        Booking b = find(key);
        if (b.getStatus() == BookingStatus.DELIVERED || b.getStatus() == BookingStatus.CANCELLED)
            throw new ApiException(HttpStatus.CONFLICT, "CLOSED", "This order is already finished");
        String bad = PinRules.check(lat, lng);
        if (bad != null) throw ApiException.bad("BAD_LOCATION", bad);
        double dist = BusinessRules.distanceMetres(props.hotelLat(), props.hotelLng(), lat, lng);
        if (dist > props.maxDeliveryKm() * 1000)
            throw new ApiException(HttpStatus.CONFLICT, "OUT_OF_AREA", String.format(Locale.ROOT, "This pin is %.1f km from the hotel - we deliver up to %.0f km", dist / 1000, props.maxDeliveryKm()));
        int moved = DoorstepRules.movedMetres(b.getLat(), b.getLng(), lat, lng);
        String state = DoorstepRules.stateFor(b.getLat(), b.getLng(), lat, lng);
        String typed = DoorstepRules.clip(addressText, 500);
        String address = typed != null ? typed : (moved > 20 || b.getAddressText() == null ? geo.reverse(lat, lng, b.getLang()) : null);
        b.setLat(lat); b.setLng(lng); b.setDistanceMetres(dist); b.setMapsLink(BusinessRules.mapsLink(lat, lng));
        if (address != null) b.setAddressText(DoorstepRules.clip(address, 500));
        if (DoorstepRules.clip(landmark, 200) != null) b.setLandmark(DoorstepRules.clip(landmark, 200));
        write(key, new DoorstepRules.Fix(state, lat, lng, acc == null ? 0 : (int) Math.min(99999, Math.round(acc)), clock.millis(), moved));
        events.publish("doorstep-confirmed", Map.of("tokenNo", b.getTokenNo(), "state", state, "moved", moved, "text", DoorstepRules.flash(state, b.getTokenNo(), moved)), null);
        ProcessLog.info(ProcessLog.JAVA, "doorstep.confirm", "token " + b.getTokenNo() + " " + state + (moved > 0 ? " (pin moved " + moved + " m)" : ""));
        return view(key);
    }

    /** Hotel: the state of each order, by customer key. */
    @Transactional(readOnly = true)
    public Map<String, String> states(Collection<String> keys) {
        Map<String, String> out = new LinkedHashMap<>();
        keys.stream().limit(200).forEach(k -> { DoorstepRules.Fix f = DoorstepRules.decode(read(k)); if (f != null) out.put(k, f.state()); });
        return out;
    }

    private Booking find(String key) {
        Booking b = bookings.findByCustomerKey(key).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
        if (b.getMode() != OrderMode.ONLINE) throw new ApiException(HttpStatus.CONFLICT, "NOT_DELIVERY", "Only delivery orders need a door-step location");
        return b;
    }
    private String read(String key) { return settings.findById(DoorstepRules.key(key)).map(AppSetting::getValue).orElse(""); }
    private void write(String key, DoorstepRules.Fix f) {
        AppSetting s = settings.findById(DoorstepRules.key(key)).orElse(new AppSetting(DoorstepRules.key(key), "", "doorstep", null));
        s.setValue(DoorstepRules.encode(f)); s.setUpdatedBy("doorstep"); s.setUpdatedAt(BusinessRules.stamp(clock));
        settings.save(s);
    }
}
