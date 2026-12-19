package com.webnine.suryafishadda.v5.welcome;

import com.webnine.suryafishadda.domain.AppSetting;
import com.webnine.suryafishadda.repo.AppSettingRepository;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import com.webnine.suryafishadda.v41.dispatch.DispatchService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDateTime;

/**
 * V5.1 microservice: ONE welcome text to the hotel's registered number the first time the app starts (FISHADDA_WELCOME_TO, default the primary number).
 * It goes through the normal outbox, so it uses whichever channel is ready and is retried until it is accepted. Sent once per number
 * (remembered in app_setting "welcome.sent.<digits>"); set FISHADDA_WELCOME_AGAIN=true to send it again at the next start.
 */
@Service
public class WelcomeSmsService {
    private final DispatchService dispatch;
    private final AppSettingRepository settings;
    private final Clock clock;
    private final String to;
    private final boolean again;
    private final String hotel, version;

    public WelcomeSmsService(DispatchService dispatch, AppSettingRepository settings, Clock clock,
                             @Value("${fishadda.welcome.to:}") String to, @Value("${fishadda.welcome.again:false}") boolean again,
                             @Value("${fishadda.name:Surya Fish Adda}") String hotel, @Value("${fishadda.version:5.1}") String version) {
        this.dispatch = dispatch; this.settings = settings; this.clock = clock; this.to = to == null ? "" : to.strip(); this.again = again; this.hotel = hotel; this.version = version;
    }

    public static String key(String phone) { return "welcome.sent." + (phone == null ? "" : phone.replaceAll("\\D", "")); }

    public static String text(String hotel, String version) {
        return "Welcome to " + hotel + "! Your SMS service (V" + version + ") is working. Customers will get order, token and payment texts from this number.";
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        try {
            if (to.isBlank() || !dispatch.enabled()) return;
            String k = key(to);
            if (!again && settings.findById(k).isPresent()) return;
            dispatch.enqueue("SMS", to, null, "Welcome", text(hotel, version), "welcome-" + k + (again ? "-" + clock.millis() : ""));
            AppSetting s = settings.findById(k).orElse(new AppSetting(k, "1", "welcome", null));
            s.setValue("1"); s.setUpdatedBy("welcome"); s.setUpdatedAt(LocalDateTime.now(clock));
            settings.save(s);
            ProcessLog.info(ProcessLog.JAVA, "welcome.queued", "welcome text queued for the registered number");
        } catch (RuntimeException e) {
            ProcessLog.error(ProcessLog.JAVA, "welcome.sms", "not queued: " + e.getMessage());
        }
    }
}
