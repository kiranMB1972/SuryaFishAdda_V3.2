package com.webnine.suryafishadda.v21.bulkpay;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.AppSetting;
import com.webnine.suryafishadda.repo.AppSettingRepository;
import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.service.BusinessRules;
import com.webnine.suryafishadda.service.SmsService;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * V2.1 UPI check: the UPI ID behind every QR code, and the one-time Rs 1 proof that money really arrives.
 * Kept in the existing app_setting table (no new table):
 * <pre>
 *   upi21.vpa.&lt;10 digits&gt;       UPI ID typed by the admin for that payee mobile
 *   upi21.verified.&lt;10 digits&gt;  the UPI ID for which Rs 1 was confirmed
 * </pre>
 */
@Service
public class UpiCheckService {
    static final String VPA_KEY = "upi21.vpa.", VERIFIED_KEY = "upi21.verified.";

    /** One payee as the screens see it. */
    public record PayeeView(String name, String mobile, String vpa, String source, boolean verified) {}

    /** Everything the payment screens need. */
    public record Status(List<PayeeView> payees, boolean verified, String testAmount, boolean testMode) {}

    private final FishAddaProperties props;
    private final AppSettingRepository settings;
    private final SmsService sms;
    private final Clock clock;

    public UpiCheckService(FishAddaProperties props, AppSettingRepository settings, SmsService sms, Clock clock) {
        this.props = props; this.settings = settings; this.sms = sms; this.clock = clock;
    }

    private String setting(String key) { return settings.findById(key).map(AppSetting::getValue).orElse(null); }

    private void save(String key, String value, String by) {
        AppSetting s = settings.findById(key).orElseGet(() -> new AppSetting(key, value, by, BusinessRules.stamp(clock)));
        s.setValue(value);
        s.setUpdatedBy(by);
        s.setUpdatedAt(BusinessRules.stamp(clock));
        settings.save(s);
    }

    public Status status() {
        List<PayeeView> out = new ArrayList<>();
        List<FishAddaProperties.Payee> active = props.upi() == null ? List.of() : props.upi().active();
        for (FishAddaProperties.Payee p : active) {
            String d = UpiCheckRules.digits(p.mobile());
            if (d == null) continue;
            UpiCheckRules.Effective e = UpiCheckRules.effective(setting(VPA_KEY + d), p.vpa(), p.mobile(), props.upi().testMode());
            out.add(new PayeeView(p.name(), p.mobile(), e.vpa(), e.source().name(), UpiCheckRules.verified(e.vpa(), setting(VERIFIED_KEY + d))));
        }
        boolean all = !out.isEmpty() && out.stream().allMatch(PayeeView::verified);
        return new Status(out, all, UpiCheckRules.TEST_AMOUNT.toPlainString(), props.upi() != null && props.upi().testMode());
    }

    /** Admin types the exact UPI ID (copied from the UPI app's profile page) for one payee mobile. */
    public Status setVpa(String mobile, String vpa, String by) {
        String d = UpiCheckRules.digits(mobile);
        if (d == null || !isPayee(d)) throw ApiException.bad("BAD_PAYEE", "Not a payee mobile number: " + mobile);
        String v = vpa == null ? "" : vpa.trim();
        if (!v.isEmpty() && !UpiCheckRules.validVpa(v)) throw ApiException.bad("BAD_VPA", "A UPI ID looks like name@bank, for example 9986100110@ybl");
        save(VPA_KEY + d, v, by);
        ProcessLog.info(ProcessLog.JAVA, "upi-id-set", "payee " + d + " UPI ID " + (v.isEmpty() ? "(cleared)" : v) + " by " + by);
        return status();
    }

    /** Admin: "Rs 1 arrived in the bank" (ok=true) or "did not arrive" (ok=false). SMS to the hotel alert number. */
    public Status markVerified(String mobile, boolean ok, String by) {
        String d = UpiCheckRules.digits(mobile);
        if (d == null || !isPayee(d)) throw ApiException.bad("BAD_PAYEE", "Not a payee mobile number: " + mobile);
        PayeeView p = status().payees().stream().filter(x -> d.equals(UpiCheckRules.digits(x.mobile()))).findFirst().orElseThrow();
        save(VERIFIED_KEY + d, ok && p.vpa() != null ? p.vpa() : "", by);
        if (ok) ProcessLog.info(ProcessLog.JAVA, "upi-check-passed", p.vpa() + " confirmed by " + by);
        else ProcessLog.warn(ProcessLog.JAVA, "upi-check-failed", p.vpa() + " - Rs 1 not received, said " + by);
        alert(PaymentSmsRules.testResult(p.vpa(), ok));
        return status();
    }

    /** Customer screen: "I have paid Rs 1". Only tells the hotel - the bank is never visible to the app. */
    public Map<String, Object> testClaim(String mobile, String ref) {
        Status s = status();
        String want = UpiCheckRules.digits(mobile);
        PayeeView p = s.payees().stream().filter(x -> want == null || want.equals(UpiCheckRules.digits(x.mobile())))
                .findFirst().orElseThrow(() -> ApiException.bad("NO_PAYEE", "No UPI payee set up"));
        String cleanRef = ref == null ? null : ref.replaceAll("[^A-Za-z0-9]", "");
        if (cleanRef != null && cleanRef.length() > 40) cleanRef = cleanRef.substring(0, 40);
        ProcessLog.info(ProcessLog.JAVA, "upi-check-claimed", "Rs 1 to " + p.vpa() + (cleanRef == null ? "" : " ref " + cleanRef));
        alert(PaymentSmsRules.testClaimed(p.vpa(), cleanRef));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("told", true);
        m.put("vpa", p.vpa());
        return m;
    }

    private boolean isPayee(String digits) {
        return props.upi() != null && props.upi().active().stream().anyMatch(p -> digits.equals(UpiCheckRules.digits(p.mobile())));
    }

    private void alert(String text) {
        String to = props.sms() == null ? null : BusinessRules.normaliseIndianMobile(props.sms().alertTo());
        if (to != null) sms.send(to, text);
    }
}
