package com.webnine.suryafishadda.v5.instantpay;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.Booking;
import com.webnine.suryafishadda.repo.BookingRepository;
import com.webnine.suryafishadda.service.*;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import com.webnine.suryafishadda.v4.bill.BillRules;
import com.webnine.suryafishadda.v4.retest.Retest;
import com.webnine.suryafishadda.v4.retest.RetestRepository;
import com.webnine.suryafishadda.v4.retest.RetestService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentLinkedDeque;

/**
 * V5.0 microservice: the Rs 1 test is confirmed in seconds, without waiting for an owner to look at a screen.
 *  1. An owner's phone forwards the bank's "Rs 1 credited" SMS (POST /api/v5/bank-sms, key in BANK_SMS_KEY) - the matching customer is confirmed at once.
 *  2. If it cannot be matched safely, both owners get an SMS with a one-tap Approve link (whoever taps first decides).
 * Hooked in by one line (NotificationService, event "retest-claimed"). Credits are held in memory for 30 minutes (a restart forgets them - the owners' link covers that).
 */
@Service
public class InstantPayService {
    private static final long KEEP_MS = 30 * 60 * 1000L;
    private final RetestRepository retests;
    private final RetestService retest;
    private final BookingRepository bookings;
    private final SmsService sms;
    private final FishAddaProperties props;
    private final Clock clock;
    private final String publicUrl, bankKey, secret;
    private final Deque<BankSmsRules.Held> credits = new ConcurrentLinkedDeque<>();
    private final Set<String> asked = Collections.newSetFromMap(new java.util.concurrent.ConcurrentHashMap<>());

    public InstantPayService(RetestRepository retests, RetestService retest, BookingRepository bookings, SmsService sms, FishAddaProperties props, Clock clock,
                             @Value("${fishadda.public-url:}") String publicUrl, @Value("${fishadda.instantpay.bank-key:}") String bankKey,
                             @Value("${fishadda.instantpay.secret:}") String secret) {
        this.retests = retests; this.retest = retest; this.bookings = bookings; this.sms = sms; this.props = props; this.clock = clock;
        this.publicUrl = BillRules.cleanBase(publicUrl); this.bankKey = bankKey == null ? "" : bankKey.strip();
        this.secret = secret == null || secret.isBlank() ? UUID.randomUUID().toString() : secret.strip();
        if (this.bankKey.isEmpty()) ProcessLog.info(ProcessLog.JAVA, "instantpay.off", "BANK_SMS_KEY is not set - bank SMS matching is off; owners get the approve link instead");
    }

    /** Once the app is up: write the 3 lines the SMS-forwarder app on the owner's phone needs (outside the project folder; the key never goes to the log). */
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void writeSetupNote() {
        try {
            if (bankKey.isEmpty()) return;
            java.nio.file.Path f = java.nio.file.Path.of(System.getProperty("user.home"), "SuryaFishAdda", "bank_sms_setup.txt");
            java.nio.file.Files.createDirectories(f.getParent());
            String base = publicUrl.isEmpty() ? "http://<this PC's address>:<port>" : publicUrl;
            java.nio.file.Files.writeString(f, "Rs 1 instant check - set this in an SMS-forwarder app on the OWNER's phone (the one that receives the bank SMS):\r\n"
                    + "  Forward only SMS from your bank that contain the word 'credited'.\r\n  URL    : " + base + "/api/v5/bank-sms\r\n  Method : POST, JSON body {\"text\":\"%message%\"}\r\n  Header : X-Bank-Key: " + bankKey + "\r\n"
                    + "The phone must reach that address (same Wi-Fi as this PC, or the Render address when hosted).\r\n");
        } catch (java.io.IOException | RuntimeException e) {
            ProcessLog.warn(ProcessLog.JAVA, "instantpay.note", "setup note not written: " + e.getMessage());
        }
    }

    public boolean bankSmsReady() { return !bankKey.isEmpty(); }
    public boolean keyOk(String given) { return bankSmsReady() && given != null && java.security.MessageDigest.isEqual(bankKey.getBytes(java.nio.charset.StandardCharsets.UTF_8), given.strip().getBytes(java.nio.charset.StandardCharsets.UTF_8)); }

    /** The forwarded bank SMS. Returns how many customers were confirmed. Never throws. */
    public int bankSms(String text) {
        try {
            BankSmsRules.Credit c = BankSmsRules.parse(text);
            if (!BankSmsRules.isOneRupee(c)) { ProcessLog.info(ProcessLog.JAVA, "instantpay.sms", "ignored (" + (c.credited() ? "amount " + c.amount() : "not a credit") + ")"); return 0; }
            credits.addLast(new BankSmsRules.Held(c.ref(), clock.millis()));
            ProcessLog.info(ProcessLog.JAVA, "instantpay.credit", "Rs 1 credit seen" + (c.ref().isEmpty() ? "" : " ref " + c.ref()));
            return match();
        } catch (RuntimeException e) {
            ProcessLog.error(ProcessLog.JAVA, "instantpay.sms", "not handled: " + e.getMessage());
            return 0;
        }
    }

    /** From the Camel notify route: a customer claimed the Rs 1. Try the bank credits; if nothing safe, ask the owners. Never throws. */
    public void onEvent(Dto.Event ev) {
        try {
            if (ev == null || !"retest-claimed".equals(ev.type()) || !(ev.data() instanceof Map<?, ?> m)) return;
            String key = String.valueOf(m.get("key"));
            if (match() > 0 && !stillWaiting(key)) return;
            askOwners(key);
        } catch (RuntimeException e) {
            ProcessLog.error(ProcessLog.JAVA, "instantpay.claim", "not handled: " + e.getMessage());
        }
    }

    private synchronized int match() {
        long now = clock.millis();
        credits.removeIf(h -> now - h.atMs() > KEEP_MS);
        LocalDate day = LocalDate.now(clock);
        List<BankSmsRules.Claim> claims = retests.findByBusinessDateAndState(day, "CLAIMED").stream()
                .map(r -> new BankSmsRules.Claim(r.getCustomerKey(), r.getTokenNo(), BankSmsRules.cleanRef(r.getUpiRef()),
                        r.getClaimedAt() == null ? now : r.getClaimedAt().atZone(clock.getZone()).toInstant().toEpochMilli())).toList();
        int done = 0;
        for (BankSmsRules.Pair p : BankSmsRules.pair(new ArrayList<>(credits), claims, now)) {
            try {
                retest.answer(day, p.claim().tokenNo(), true);
                credits.remove(p.credit());
                done++;
                ProcessLog.info(ProcessLog.JAVA, "instantpay.confirmed", "token " + p.claim().tokenNo() + " by " + p.how());
            } catch (RuntimeException e) {
                ProcessLog.error(ProcessLog.JAVA, "instantpay.confirm", "token " + p.claim().tokenNo() + ": " + e.getMessage());
            }
        }
        return done;
    }

    private boolean stillWaiting(String key) { return retests.findById(key).map(r -> "CLAIMED".equals(r.getState())).orElse(false); }

    /** SMS both owners the signed link - once per claim. */
    private void askOwners(String key) {
        if (!asked.add(key)) return;
        Booking b = bookings.findByCustomerKey(key).orElse(null);
        if (b == null) return;
        if (publicUrl.isEmpty()) { ProcessLog.info(ProcessLog.JAVA, "instantpay.ask", "no public address (FISHADDA_PUBLIC_URL / Render) - owners are told by the normal Rs 1 alert only"); return; }
        List<FishAddaProperties.Payee> owners = props.upi() == null ? List.of() : props.upi().payees();
        String[] tags = {"P", "S"};
        for (int i = 0; i < owners.size() && i < tags.length; i++) {
            String to = BusinessRules.normaliseIndianMobile(owners.get(i).mobile());
            if (to == null) continue;
            sms.send(to, BankSmsRules.ownerSms(props.name(), b.getTokenNo(), publicUrl + "/api/v5/approve/" + BankSmsRules.sign(secret, key, tags[i])));
        }
        ProcessLog.info(ProcessLog.JAVA, "instantpay.ask", "token " + b.getTokenNo() + " - approve link sent to the owners");
    }

    // ---- the owner's page ------------------------------------------------------------------------------------------------------------------

    public String page(String token) {
        String[] v = BankSmsRules.verify(secret, token);
        if (v == null) throw ApiException.notFound("BAD_LINK", "This link is not valid");
        Booking b = bookings.findByCustomerKey(v[0]).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
        String st = retests.findById(v[0]).map(Retest::getState).orElse("NONE");
        return BankSmsRules.page(props.name(), b.getTokenNo(), st, "/api/v5/approve/" + token);
    }

    public String decide(String token, boolean yes) {
        String[] v = BankSmsRules.verify(secret, token);
        if (v == null) throw ApiException.notFound("BAD_LINK", "This link is not valid");
        Booking b = bookings.findByCustomerKey(v[0]).orElseThrow(() -> ApiException.notFound("NO_BOOKING", "Order not found"));
        try { retest.answer(b.getBusinessDate(), b.getTokenNo(), yes); } catch (ApiException e) { /* already decided by the other owner */ }
        ProcessLog.info(ProcessLog.JAVA, "instantpay.owner", "token " + b.getTokenNo() + (yes ? " received" : " not received") + " by owner " + v[1]);
        return page(token);
    }
}
