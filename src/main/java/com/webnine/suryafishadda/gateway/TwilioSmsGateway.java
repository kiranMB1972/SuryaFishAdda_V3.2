package com.webnine.suryafishadda.gateway;

import com.webnine.suryafishadda.config.FishAddaProperties;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

/** Twilio over plain HTTPS (no Twilio library). Ready when TWILIO_SID / TWILIO_TOKEN / TWILIO_FROM are set. */
@Component
@Order(1)
public class TwilioSmsGateway implements SmsGateway {
    private final FishAddaProperties.Sms cfg;
    private final RestClient http;

    public TwilioSmsGateway(FishAddaProperties props) {
        this.cfg = props.sms();
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(5000);
        f.setReadTimeout(8000);
        this.http = RestClient.builder().requestFactory(f).build();
    }

    @Override public String name() { return "Twilio"; }
    @Override public boolean ready() { return cfg != null && cfg.twilioReady(); }

    @Override
    public void send(String to, String text) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("To", to);
        form.add("From", cfg.twilioFrom());
        form.add("Body", text);
        String basic = Base64.getEncoder().encodeToString((cfg.twilioSid() + ":" + cfg.twilioToken()).getBytes(StandardCharsets.UTF_8));
        http.post()
            .uri("https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json", cfg.twilioSid())
            .header("Authorization", "Basic " + basic)
            .contentType(MediaType.APPLICATION_FORM_URLENCODED)
            .body(form)
            .retrieve().toBodilessEntity();
    }
}
