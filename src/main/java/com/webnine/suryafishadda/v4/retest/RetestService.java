package com.webnine.suryafishadda.v4.retest;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.Booking;
import com.webnine.suryafishadda.domain.BookingStatus;
import com.webnine.suryafishadda.repo.BookingRepository;
import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.service.BusinessRules;
import com.webnine.suryafishadda.service.SmsService;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** V4.0 microservice: the Rs 1 UPI test - customer claims, the hotel confirms, the net amount follows. Never throws into the SMS path. */
@Service
public class RetestService {
    private final RetestRepository repo;
    private final BookingRepository bookings;
    private final SmsService sms;
    private final FishAddaProperties props;
    private final Clock clock;
    private final com.webnine.suryafishadda.service.Events events;                       // V5.0: tells the instant-check service

    public RetestService(RetestRepository repo, BookingRepository bookings, SmsService sms, FishAddaProperties props, Clock clock, com.webnine.suryafishadda.service.Events events) {
        this.repo = repo; this.bookings = bookings; this.sms = sms; this.props = props; this.clock = clock; this.events = events;
    }

    private Booking booking(String key) {
        return bookings.findByCustomerKey(key).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
    }

    /** What the payment screen shows: state, the Rs 1, the bill and the net amount. */
    public Map<String, Object> view(Booking b, String state) {
        BigDecimal grand = b.getGrandTotal();
        String st = RetestRules.state(state);
        return Map.of("state", st, "amount", RetestRules.ONE, "grandTotal", grand, "net", RetestRules.net(grand, st),
                "eligible", RetestRules.eligible(grand) && !b.isPaid());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> view(String key) {
        Booking b = booking(key);
        return view(b, repo.findById(key).map(Retest::getState).orElse(RetestRules.NONE));
    }

    /** The customer paid Re 1 by the QR and tells the hotel (optional UPI reference). */
    @Transactional
    public Map<String, Object> claim(String key, String ref) {
        Booking b = booking(key);
        if (b.getStatus() == BookingStatus.CANCELLED) throw ApiException.bad("CANCELLED", "This order was cancelled");
        if (b.isPaid()) throw ApiException.bad("ALREADY_PAID", "This order is already paid");
        if (!RetestRules.eligible(b.getGrandTotal())) throw ApiException.bad("TOO_SMALL", "The Rs 1 test needs a bill above Rs 1");
        Retest r = repo.findById(key).orElseGet(() -> new Retest(key, b.getBusinessDate(), b.getTokenNo()));
        if (!RetestRules.canMove(r.getState(), RetestRules.CLAIMED)) {
            if (RetestRules.CLAIMED.equals(r.getState()) || RetestRules.CONFIRMED.equals(r.getState())) return view(b, r.getState());   // tapped twice: nothing changes
            throw ApiException.bad("BAD_STATE", "The Rs 1 test cannot be started now");
        }
        r.setState(RetestRules.CLAIMED);
        r.setUpiRef(RetestRules.cleanRef(ref));
        r.setClaimedAt(BusinessRules.stamp(clock));
        repo.save(r);
        ProcessLog.info(ProcessLog.JAVA, "retest.claimed", "token " + b.getTokenNo() + " ref " + r.getUpiRef());
        events.publish("retest-claimed", java.util.Map.of("key", key, "tokenNo", b.getTokenNo()), null);   // V5.0: bank SMS match / owners' approve link
        alert("Rs 1 UPI test: token " + b.getTokenNo() + " says Rs 1 paid" + (r.getUpiRef().isEmpty() ? "" : " ref " + r.getUpiRef()) + ". Check the bank, then tap 'Rs 1 received' in Hotel admin.");
        return view(b, r.getState());
    }

    /** Hotel admin: the Rs 1 arrived (confirmed = true) or did not (false). Customer gets an SMS either way. */
    @Transactional
    public Map<String, Object> answer(LocalDate day, int token, boolean confirmed) {
        Booking b = bookings.findByBusinessDateAndTokenNo(day, token).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "No token " + token));
        Retest r = repo.findByBusinessDateAndTokenNo(day, token).orElseThrow(() -> ApiException.bad("NO_RETEST", "The customer has not claimed a Rs 1 test for token " + token));
        String to = confirmed ? RetestRules.CONFIRMED : RetestRules.NONE;
        if (!RetestRules.canMove(r.getState(), to)) {
            if (to.equals(r.getState())) return view(b, r.getState());
            throw ApiException.bad("BAD_STATE", "The Rs 1 is " + r.getState() + " - it cannot be changed that way");
        }
        r.setState(to);
        if (confirmed) r.setConfirmedAt(BusinessRules.stamp(clock));
        repo.save(r);
        ProcessLog.info(ProcessLog.JAVA, confirmed ? "retest.confirmed" : "retest.rejected", "token " + token);
        Map<String, Object> v = view(b, r.getState());
        sms.send(b.getPhone(), confirmed ? RetestRules.confirmedSms(props.name(), token, (BigDecimal) v.get("net")) : RetestRules.notReceivedSms(props.name(), token));
        return v;
    }

    /** Admin list: Rs 1 tests waiting for the hotel's answer today. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> waiting(LocalDate day) {
        return repo.findByBusinessDateAndState(day, RetestRules.CLAIMED).stream()
                .map(r -> Map.<String, Object>of("tokenNo", r.getTokenNo(), "upiRef", r.getUpiRef() == null ? "" : r.getUpiRef())).toList();
    }

    /** The Rs 1 already confirmed for a booking (bill PDF): ZERO when none. */
    @Transactional(readOnly = true)
    public BigDecimal confirmedAmount(String key) {
        return repo.findById(key).filter(r -> RetestRules.CONFIRMED.equals(r.getState())).map(r -> RetestRules.ONE).orElse(BigDecimal.ZERO.setScale(2));
    }

    private void alert(String text) {
        String to = props.sms() == null ? null : props.sms().alertTo();
        if (to != null && !to.isBlank()) sms.send(to, text);
    }
}
