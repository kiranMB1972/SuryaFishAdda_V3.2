package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import com.webnine.suryafishadda.v24.radio.RadioRules;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;

/**
 * V4.1.3 asks a station address what it really is (response header only, the body is never read) and remembers the answer for an hour.
 * Used on the admin's own AIR / station lists so a pasted web page can never reach the player. A silent server counts as UNKNOWN (kept).
 */
public final class StreamProbe {
    private StreamProbe() { }
    private record Seen(String verdict, long at) { }
    private static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).followRedirects(HttpClient.Redirect.NORMAL).build();
    private static final Map<String, Seen> CACHE = new ConcurrentHashMap<>();
    private static final long HOUR = 3_600_000L, MINUTE = 60_000L;

    static String verdictOf(String url) {
        Seen s = CACHE.get(url);
        long now = System.currentTimeMillis();
        if (s != null && now - s.at() < (StreamRules.UNKNOWN.equals(s.verdict()) ? MINUTE : HOUR)) return s.verdict();
        String v;
        try {
            HttpRequest r = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(5)).header("User-Agent", RadioRules.USER_AGENT).header("Icy-MetaData", "0").GET().build();
            HttpResponse<java.io.InputStream> resp = HTTP.send(r, HttpResponse.BodyHandlers.ofInputStream());
            try (java.io.InputStream in = resp.body()) { v = StreamRules.verdict(resp.headers().firstValue("content-type").orElse(""), url); }
        } catch (InterruptedException e) { Thread.currentThread().interrupt(); v = StreamRules.UNKNOWN; }
        catch (Exception e) { v = StreamRules.verdict("", url); }          // no answer: the address alone decides (page extension), else UNKNOWN
        CACHE.put(url, new Seen(v, now));
        return v;
    }

    /** The list without pages / playlists (side by side, at most ~5 s). Every skipped entry is an ERROR line in Run Anomolies (owner: log every abnormal behaviour). */
    public static List<RadioRules.Item> playable(List<RadioRules.Item> items) {
        if (items == null || items.isEmpty()) return items;
        List<CompletableFuture<String>> asks = items.stream().map(i -> CompletableFuture.supplyAsync(() -> verdictOf(i.url()))).toList();
        java.util.ArrayList<RadioRules.Item> keep = new java.util.ArrayList<>();
        for (int k = 0; k < items.size(); k++) {
            String v = asks.get(k).join();
            if (StreamRules.playable(v)) keep.add(items.get(k));
            else ProcessLog.error(ProcessLog.JAVA, "radio.station", "\"" + items.get(k).title() + "\" skipped: " + StreamRules.why(v) + " (" + items.get(k).url() + ") - paste a direct stream address in Admin > AIR & songs");
        }
        return keep;
    }
}
