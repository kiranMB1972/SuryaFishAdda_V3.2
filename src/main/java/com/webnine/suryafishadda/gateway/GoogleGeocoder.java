package com.webnine.suryafishadda.gateway;

import com.fasterxml.jackson.databind.JsonNode;
import com.webnine.suryafishadda.config.FishAddaProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Locale;
import java.util.Optional;

/** Google Geocoding API, in the customer's language. The key stays on the server. */
@Component
@Order(1)
public class GoogleGeocoder implements Geocoder {
    private static final Logger log = LoggerFactory.getLogger(GoogleGeocoder.class);
    private final FishAddaProperties.Google cfg;
    private final RestClient http;
    private volatile boolean warned;

    public GoogleGeocoder(FishAddaProperties props) {
        this.cfg = props.google();
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(3000);
        f.setReadTimeout(3000);
        this.http = RestClient.builder().requestFactory(f).build();
    }

    @Override public String name() { return "Google"; }
    @Override public boolean ready() { return cfg != null && cfg.ready(); }

    @Override
    public Optional<String> reverse(double lat, double lng, String lang) {
        try {
            JsonNode j = http.get()
                    .uri("https://maps.googleapis.com/maps/api/geocode/json?latlng={lat},{lng}&language={lang}&key={key}",
                            String.format(Locale.ROOT, "%.6f", lat), String.format(Locale.ROOT, "%.6f", lng), lang, cfg.mapsApiKey())
                    .retrieve().body(JsonNode.class);
            String status = j == null ? "EMPTY" : j.path("status").asText();
            if (!"OK".equals(status)) {
                if (!warned) {
                    warned = true;
                    log.warn("Google Geocoding gave no address: {} {} - using OpenStreetMap. (REQUEST_DENIED = enable 'Geocoding API' for the key)",
                            status, j == null ? "" : j.path("error_message").asText(""));
                }
                return Optional.empty();
            }
            String address = j.path("results").path(0).path("formatted_address").asText(null);
            return Optional.ofNullable(address).filter(s -> !s.isBlank());
        } catch (Exception e) {
            log.info("Google geocoding skipped ({})", e.getClass().getSimpleName());
            return Optional.empty();
        }
    }
}
