package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.AsyncRunner;
import com.webnine.suryafishadda.gateway.Geocoder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.CompletableFuture;

/**
 * GPS point -> written address, NON-BLOCKING (V1.2): the lookup runs on a virtual thread while the order is being
 * prepared; geocoders are tried in order (Google, then OpenStreetMap) with a lazy stream that stops at the first
 * answer; the whole lookup never takes more than 6 seconds. A small cache answers repeat points at once.
 */
@Service
public class GeoService {
    private static final Duration LIMIT = Duration.ofSeconds(6);
    private final List<Geocoder> geocoders;
    private final AsyncRunner async;
    private final Map<String, String> cache = Collections.synchronizedMap(new LinkedHashMap<>(64, 0.75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, String> e) { return size() > 500; }
    });

    public GeoService(List<Geocoder> geocoders, AsyncRunner async) { this.geocoders = geocoders; this.async = async; }

    public CompletableFuture<Optional<String>> reverseAsync(double lat, double lng, String lang) {
        String l = lang == null || lang.isBlank() ? "en" : lang;
        String key = String.format(Locale.ROOT, "%.4f,%.4f,%s", lat, lng, l);     // ~10 m cells
        String hit = cache.get(key);
        if (hit != null) return CompletableFuture.completedFuture(Optional.of(hit));
        return async.supply(() -> geocoders.stream()
                        .filter(Geocoder::ready)
                        .map(g -> g.reverse(lat, lng, l))
                        .flatMap(Optional::stream)
                        .findFirst(), LIMIT, Optional.<String>empty())
                .thenApply(found -> { found.ifPresent(a -> cache.put(key, a)); return found; });
    }

    /** Blocking form for callers that need the answer now. */
    public String reverse(double lat, double lng, String lang) { return reverseAsync(lat, lng, lang).join().orElse(null); }
}
