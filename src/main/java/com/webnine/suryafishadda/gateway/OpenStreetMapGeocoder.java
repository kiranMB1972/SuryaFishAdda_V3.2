package com.webnine.suryafishadda.gateway;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Locale;
import java.util.Optional;

/** OpenStreetMap (Nominatim) - free, no key; asked when Google has no address. */
@Component
@Order(2)
public class OpenStreetMapGeocoder implements Geocoder {
    private static final Logger log = LoggerFactory.getLogger(OpenStreetMapGeocoder.class);
    private final RestClient http;

    public OpenStreetMapGeocoder() {
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(3000);
        f.setReadTimeout(3000);
        this.http = RestClient.builder().requestFactory(f).build();
    }

    @Override public String name() { return "OpenStreetMap"; }
    @Override public boolean ready() { return true; }

    @Override
    public Optional<String> reverse(double lat, double lng, String lang) {
        try {
            JsonNode j = http.get()
                    .uri("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat={lat}&lon={lng}&accept-language={lang},en",
                            String.format(Locale.ROOT, "%.6f", lat), String.format(Locale.ROOT, "%.6f", lng), lang)
                    .header("User-Agent", "SuryaFishAdda/1.2 (WebNine Technology, Kollegal)")
                    .retrieve().body(JsonNode.class);
            String address = j == null ? null : j.path("display_name").asText(null);
            return Optional.ofNullable(address).filter(s -> !s.isBlank());
        } catch (Exception e) {
            log.info("OpenStreetMap address lookup skipped ({})", e.getClass().getSimpleName());
            return Optional.empty();
        }
    }
}
