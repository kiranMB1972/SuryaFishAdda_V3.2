package com.webnine.suryafishadda.v24.radio;

import com.webnine.suryafishadda.domain.AppSetting;
import com.webnine.suryafishadda.repo.AppSettingRepository;
import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.service.BusinessRules;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Duration;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;

/**
 * V2.4 devotional radio - storage (the existing app_setting table, no new tables) and the once-a-day YouTube search.
 * Keys per language: radio.links.&lt;lang&gt; (admin's pasted links), radio.found.&lt;lang&gt; (last search results),
 * radio.picked.&lt;lang&gt; (ticked result ids), radio.searched.&lt;lang&gt; (day of the last search).
 * The API key comes from YOUTUBE_API_KEY (secrets.properties / environment) and is never logged or sent to the browser.
 * V2.4 LIVE RADIO: radio.live.&lt;lang&gt; / radio.liveday.&lt;lang&gt; = live devotional stations from the free Radio Browser directory (no key),
 * looked up at most once a day per language, in the background. The sound goes from the station straight to the browser (never through this server).
 */
@Service
public class RadioService {
    public record LangView(String lang, String query, List<RadioRules.Item> links, List<RadioRules.Item> found, List<String> picked, String searchedOn,
                           List<RadioRules.Item> live, String liveOn) {}   // V2.4: live stations (Radio Browser) and the day they were looked up
    public record Playing(String lang, List<RadioRules.Item> items, String source) {}

    private final AppSettingRepository repo;
    private final Clock clock;
    private final String apiKey;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final Set<String> searching = ConcurrentHashMap.newKeySet();      // one search per language at a time

    public RadioService(AppSettingRepository repo, Clock clock, @Value("${fishadda.radio.youtube-api-key:}") String apiKey) {
        this.repo = repo; this.clock = clock; this.apiKey = apiKey == null ? "" : apiKey.strip();
    }

    public boolean keySet() { return !apiKey.isEmpty(); }

    private String get(String k) { return repo.findById(k).map(AppSetting::getValue).orElse(""); }

    private void put(String k, String v, String by) {
        AppSetting s = repo.findById(k).orElse(new AppSetting(k, v, by, null));
        s.setValue(v); s.setUpdatedBy(by); s.setUpdatedAt(BusinessRules.stamp(clock));
        repo.save(s);
    }

    private static String lang(String l) {
        if (!RadioRules.known(l)) throw ApiException.bad("BAD_LANG", "Unknown language: " + l);
        return l;
    }

    private List<String> picked(String l) { String p = get("radio.picked." + l); return p.isBlank() ? List.of() : Arrays.asList(p.split(",")); }

    public LangView view(String l) {
        lang(l);
        return new LangView(l, RadioRules.query(l), RadioRules.load(get("radio.links." + l)), RadioRules.load(get("radio.found." + l)), picked(l), get("radio.searched." + l),
                RadioRules.load(get("radio.live." + l)), get("radio.liveday." + l));
    }

    public Map<String, Object> all() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("keySet", keySet());
        m.put("liveSource", "Radio Browser (radio-browser.info) - free, open directory of internet radio");
        m.put("languages", RadioRules.languages().stream().map(this::view).toList());
        return m;
    }

    /** What a customer's radio plays now. Starts the day's search in the background when it is due (never waits for it). */
    public Playing playing(String l) {
        LangView v = view(l);
        String today = BusinessRules.DAY.format(BusinessRules.nowIndia(clock));
        if (RadioRules.searchDue(v.liveOn(), today)) CompletableFuture.runAsync(() -> findLive(l, "auto"));             // V2.4: live stations, no key needed
        if (keySet() && RadioRules.searchDue(v.searchedOn(), today)) CompletableFuture.runAsync(() -> search(l, "auto"));
        List<RadioRules.Item> items = RadioRules.fullList(v.links(), v.live(), v.found(), v.picked());
        String source = items.isEmpty() ? "none" : items.get(0).kind().equals("stream") ? "live" : "youtube";
        return new Playing(l, items, source);
    }

    public LangView save(String l, String linksText, List<String> picked, String by) {
        lang(l);
        List<RadioRules.Item> links = RadioRules.parseLinks(linksText);
        put("radio.links." + l, RadioRules.store(links), by);
        List<String> ids = picked == null ? List.of() : picked.stream().filter(s -> s != null && s.matches("[A-Za-z0-9_-]{11}")).distinct().limit(RadioRules.MAX_FOUND).toList();
        put("radio.picked." + l, String.join(",", ids), by);
        ProcessLog.info(ProcessLog.JAVA, "update.radio", l + ": " + links.size() + " link(s), " + ids.size() + " ticked");
        return view(l);
    }

    /** Runs the YouTube search for one language now (admin button, or once a day automatically). Returns the new view. */
    public LangView search(String l, String by) {
        lang(l);
        if (!keySet()) throw ApiException.bad("NO_YOUTUBE_KEY", "Add YOUTUBE_API_KEY to secrets.properties to let the radio search YouTube (see HELPME).");
        if (!searching.add(l)) return view(l);
        long t0 = System.nanoTime();
        try {
            HttpRequest r = HttpRequest.newBuilder(URI.create(RadioRules.searchPath(l) + "&key=" + apiKey)).timeout(Duration.ofSeconds(8)).GET().build();
            HttpResponse<String> resp = http.send(r, HttpResponse.BodyHandlers.ofString());
            long ms = (System.nanoTime() - t0) / 1_000_000;
            if (resp.statusCode() != 200) {
                ProcessLog.warn(ProcessLog.JAVA, "radio.search", l + ": YouTube answered " + resp.statusCode() + " in " + ms + " ms (quota or key problem) - the saved list is kept");
                if ("auto".equals(by)) put("radio.searched." + l, BusinessRules.DAY.format(BusinessRules.nowIndia(clock)), by);   // do not retry all day
                return view(l);
            }
            List<RadioRules.Item> found = RadioRules.parseSearch(resp.body());
            put("radio.found." + l, RadioRules.store(found), by);
            put("radio.searched." + l, BusinessRules.DAY.format(BusinessRules.nowIndia(clock)), by);
            ProcessLog.info(ProcessLog.JAVA, "radio.search", l + ": " + found.size() + " song(s) found in " + ms + " ms");
            return view(l);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return view(l);
        } catch (Exception e) {
            ProcessLog.warn(ProcessLog.JAVA, "radio.search", l + ": no internet or YouTube not reachable (" + e.getClass().getSimpleName() + ") - the saved list is kept");
            return view(l);
        } finally {
            searching.remove(l);
        }
    }

    // ------------------------------------------------------------------ V2.4 live radio (Radio Browser)
    private final Set<String> finding = ConcurrentHashMap.newKeySet();
    private final Set<String> playedToday = ConcurrentHashMap.newKeySet();

    /** The directory's servers: the DNS list of all.api.radio-browser.info (as the directory asks), else a fixed list. */
    public List<String> servers() {          // V3.0: public, the radio-dial microservice (v30/radiodial) uses the same directory servers
        List<String> out = new java.util.ArrayList<>();
        try {
            for (java.net.InetAddress a : java.net.InetAddress.getAllByName("all.api.radio-browser.info")) {
                String h = a.getCanonicalHostName();
                if (h != null && h.endsWith(".api.radio-browser.info") && !out.contains(h)) out.add(h);
            }
        } catch (Exception e) { /* no DNS: the fixed list below */ }
        java.util.Collections.shuffle(out);
        RadioRules.FALLBACK_SERVERS.stream().filter(h -> !out.contains(h)).forEach(out::add);
        return out;
    }

    /** Looks up live devotional stations for one language now (admin button, or once a day automatically). Never throws for network trouble. */
    public LangView findLive(String l, String by) {
        lang(l);
        if (!finding.add(l)) return view(l);
        long t0 = System.nanoTime();
        try {
            List<String> answers = new java.util.ArrayList<>();
            List<String> servers = servers();
            int server = 0;
            for (String path : RadioRules.livePaths(l)) {
                String body = null;
                while (body == null && server < servers.size()) {
                    try {
                        HttpRequest r = HttpRequest.newBuilder(URI.create("https://" + servers.get(server) + path)).timeout(Duration.ofSeconds(8))
                                .header("User-Agent", RadioRules.USER_AGENT).GET().build();
                        HttpResponse<String> resp = http.send(r, HttpResponse.BodyHandlers.ofString());
                        if (resp.statusCode() == 200) body = resp.body(); else server++;
                    } catch (InterruptedException e) { Thread.currentThread().interrupt(); return view(l); }
                    catch (Exception e) { server++; }                                      // this server is down: the next one
                }
                if (body == null) break;                                                   // every server failed: keep yesterday's list
                answers.add(body);
                if (RadioRules.pickStations(answers, RadioRules.MAX_LIVE).size() >= RadioRules.MAX_LIVE) break;
            }
            long ms = (System.nanoTime() - t0) / 1_000_000;
            List<RadioRules.Item> live = RadioRules.pickStations(answers, RadioRules.MAX_LIVE);
            if (answers.isEmpty()) {
                ProcessLog.warn(ProcessLog.JAVA, "radio.live", l + ": the radio directory was not reachable (" + ms + " ms) - yesterday's stations are kept");
                return view(l);
            }
            if (!live.isEmpty()) put("radio.live." + l, RadioRules.store(live), by);
            put("radio.liveday." + l, BusinessRules.DAY.format(BusinessRules.nowIndia(clock)), by);
            ProcessLog.info(ProcessLog.JAVA, "radio.live", l + ": " + live.size() + " live station(s) found", ms);
            return view(l);
        } finally {
            finding.remove(l);
        }
    }

    /** The browser started a live station: tell the directory once (its "clicks" keep good stations on top - the directory asks apps to do this). */
    public void played(String stationId) {
        if (!RadioRules.stationId(stationId)) return;
        String key = BusinessRules.DAY.format(BusinessRules.nowIndia(clock)) + "|" + stationId;           // once per station per day (the directory counts no more anyway)
        if (playedToday.size() > 500) playedToday.clear();
        if (!playedToday.add(key)) return;
        CompletableFuture.runAsync(() -> {
            for (String h : servers()) {
                try {
                    HttpRequest r = HttpRequest.newBuilder(URI.create("https://" + h + "/json/url/" + stationId)).timeout(Duration.ofSeconds(6)).header("User-Agent", RadioRules.USER_AGENT).GET().build();
                    if (http.send(r, HttpResponse.BodyHandlers.discarding()).statusCode() == 200) { ProcessLog.info(ProcessLog.JAVA, "radio.played", stationId); return; }
                } catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
                catch (Exception e) { /* next server */ }
            }
        });
    }
}
