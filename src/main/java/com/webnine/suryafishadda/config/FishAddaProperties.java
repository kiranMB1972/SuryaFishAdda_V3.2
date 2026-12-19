package com.webnine.suryafishadda.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;

/** Everything under fishadda.* in application.properties. */
@ConfigurationProperties(prefix = "fishadda")
public record FishAddaProperties(
        String version,
        String name,
        String address,
        LocalTime opens,
        LocalTime closes,
        double hotelLat,
        double hotelLng,
        int atHotelRadiusMetres,
        double maxDeliveryKm,
        int addressConfirmSeconds,
        BigDecimal deliveryCharge,
        int sessionHours,
        Sms sms,
        Upi upi,
        Google google,
        Razorpay razorpay,
        Seed seed,
        Eod eod,
        Db db) {

    /** Razorpay gateway: keyId is public (goes to the browser), keySecret never leaves the server. */
    public record Razorpay(String keyId, String keySecret) {
        public boolean ready() { return notBlank(keyId) && notBlank(keySecret); }
        public boolean testMode() { return notBlank(keyId) && keyId.startsWith("rzp_test_"); }
    }
    public record Google(String mapsApiKey) {
        public boolean ready() { return notBlank(mapsApiKey); }
    }
    /** testMode = true: only testPayee is offered to customers (developer pays himself to prove the money arrives). */
    public record Upi(java.util.List<Payee> payees, boolean testMode, Payee testPayee) {
        public java.util.List<Payee> active() {
            if (testMode && testPayee != null && notBlank(testPayee.mobile())) return java.util.List.of(testPayee);
            return payees == null ? java.util.List.of() : payees;
        }
    }
    public record Payee(String name, String mobile, String vpa) {}
    public record Sms(String twilioSid, String twilioToken, String twilioFrom, String alertTo) {
        public boolean twilioReady() { return notBlank(twilioSid) && notBlank(twilioToken) && notBlank(twilioFrom); }
    }
    public record Seed(String adminPassword) {}
    public record Eod(String cron, String rscript, String outputDir) {}
    public record Db(String aivenUrl, String aivenUser, String aivenPassword, String offlineUrl, boolean forceOffline) {
        public boolean cloud() { return notBlank(aivenUrl) && !forceOffline; }
    }

    static boolean notBlank(String s) { return s != null && !s.isBlank(); }
}
