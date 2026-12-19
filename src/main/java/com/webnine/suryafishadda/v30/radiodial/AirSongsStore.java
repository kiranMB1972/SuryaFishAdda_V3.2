package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.domain.AppSetting;
import com.webnine.suryafishadda.repo.AppSettingRepository;
import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.service.BusinessRules;
import com.webnine.suryafishadda.v24.radio.RadioRules;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;

/**
 * V3.1 storage for the AIR (per state) and YouTube songs (per language) lists - the existing app_setting table, no new tables.
 * Keys: radio.air.&lt;state&gt; (admin's "Name|stream" lines), radio.songs.&lt;lang&gt; (admin's YouTube links),
 * radio.sfound.&lt;lang&gt; / radio.ssearched.&lt;lang&gt; (the daily "&lt;Language&gt; songs" search; only when YOUTUBE_API_KEY is set - YouTube's free quota).
 */
@Service
public class AirSongsStore {
    private static final Logger LOG = LoggerFactory.getLogger(AirSongsStore.class);
    private final AppSettingRepository repo;
    private final Clock clock;
    private final String apiKey;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final Set<String> searching = ConcurrentHashMap.newKeySet();

    public AirSongsStore(AppSettingRepository repo, Clock clock, @Value("${fishadda.radio.youtube-api-key:}") String apiKey) {
        this.repo = repo; this.clock = clock; this.apiKey = apiKey == null ? "" : apiKey.strip();
    }

    /** V4.1.1: the last good directory list of a state, kept in the database (the in-memory copy is lost on every restart / Render sleep). */
    public List<RadioRules.Item> airCache(String st) { return AirSongsRules.parseAir(get("radio.aircache." + AirSongsRules.slug(st)), st); }
    public void saveAirCache(String st, List<RadioRules.Item> items) {
        if (items != null && !items.isEmpty()) put("radio.aircache." + AirSongsRules.slug(st), AirSongsRules.storeAir(items), "auto");
    }

    private String get(String k) { return repo.findById(k).map(AppSetting::getValue).orElse(""); }

    private void put(String k, String v, String by) {
        AppSetting s = repo.findById(k).orElse(new AppSetting(k, v, by, null));
        s.setValue(v); s.setUpdatedBy(by); s.setUpdatedAt(BusinessRules.stamp(clock));
        repo.save(s);
    }

    private static String state(String s) {
        String st = AirSongsRules.state(s == null || s.isBlank() ? AirSongsRules.HOME_STATE : s);
        if (st == null) throw ApiException.bad("BAD_STATE", "Unknown state: " + s);
        return st;
    }

    // ------------------------------------------------------------------ AIR
    /** The admin's stations of one state (as items). */
    public List<RadioRules.Item> airAdmin(String state) {
        String st = state(state);
        return AirSongsRules.parseAir(get(AirSongsRules.key(st)), st);
    }

    /** States the customer can pick: Karnataka and (V6.0) Tamil Nadu = AIR Chennai always, others once the admin has added stations. */
    public List<String> airStates() {
        return AirSongsRules.STATES.stream().filter(s -> AirSongsRules.alwaysShown(s) || !get(AirSongsRules.key(s)).isBlank()).toList();
    }

    /** Admin view: every state with its text. */
    public Map<String, Object> airView() {
        Map<String, String> texts = new LinkedHashMap<>();
        AirSongsRules.STATES.forEach(s -> texts.put(s, get(AirSongsRules.key(s))));
        return Map.of("states", AirSongsRules.STATES, "texts", texts, "home", AirSongsRules.HOME_STATE);
    }

    public Map<String, Object> saveAir(String state, String text, String by) {
        String st = state(state);
        List<RadioRules.Item> items = AirSongsRules.parseAir(text, st);
        put(AirSongsRules.key(st), AirSongsRules.storeAir(items), by);
        ProcessLog.info(ProcessLog.JAVA, "update.air", st + ": " + items.size() + " station(s) by " + by);
        LOG.info("AIR stations of {} saved by {}: {}", st, by, items.size());
        return Map.of("state", st, "count", items.size(), "text", get(AirSongsRules.key(st)));
    }

    // ------------------------------------------------------------------ songs (YouTube)
    private static String lang(String l) {
        if (!RadioRules.known(l)) throw ApiException.bad("BAD_LANG", "Unknown language: " + l);
        return l;
    }

    public String songsText(String l) { return get("radio.songs." + lang(l)); }

    /** Admin's YouTube links of the language (videos / playlists only - a station address is not a song). */
    public List<RadioRules.Item> songsAdmin(String l) { return RadioRules.load(songsText(l)).stream().filter(i -> !i.kind().equals("stream")).toList(); }

    public Map<String, String> songsView() {
        Map<String, String> m = new LinkedHashMap<>();
        RadioRules.languages().forEach(l -> m.put(l, songsText(l)));
        return m;
    }

    public Map<String, Object> saveSongs(String l, String text, String by) {
        lang(l);
        List<RadioRules.Item> items = RadioRules.parseLinks(text).stream().filter(i -> !i.kind().equals("stream")).toList();
        put("radio.songs." + l, RadioRules.store(items), by);
        ProcessLog.info(ProcessLog.JAVA, "update.songs", l + ": " + items.size() + " YouTube link(s) by " + by);
        return Map.of("lang", l, "count", items.size(), "text", songsText(l));
    }

    /** The songs of a language: the admin's links, then the last search's. Starts the day's search in the background when due (never waits for it). */
    public List<RadioRules.Item> songs(String l) {
        lang(l);
        String today = BusinessRules.DAY.format(BusinessRules.nowIndia(clock));
        if (!apiKey.isEmpty() && RadioRules.searchDue(get("radio.ssearched." + l), today)) CompletableFuture.runAsync(() -> search(l));
        List<RadioRules.Item> out = new java.util.ArrayList<>(songsAdmin(l));
        RadioRules.load(get("radio.sfound." + l)).stream().filter(f -> out.stream().noneMatch(o -> o.id().equals(f.id()))).forEach(out::add);
        return out;
    }

    public boolean keySet() { return !apiKey.isEmpty(); }

    // ------------------------------------------------------------------ learn a language (free YouTube lessons)
    /** The languages taught (code -> English name), in the order the radio bar lists them. */
    public static final Map<String, String> LEARN = new LinkedHashMap<>();
    static {
        LEARN.put("es", "Spanish"); LEARN.put("fr", "French"); LEARN.put("ru", "Russian"); LEARN.put("zh", "Mandarin Chinese"); LEARN.put("ja", "Japanese"); LEARN.put("ko", "Korean");
    }
    /** Free French playlists of the Summer Languages channel (shown until the admin saves his own; the other languages start empty - paste links or set a YouTube key). */
    static final String FRENCH_DEFAULT = "p:PLMlWbpYXiZxGaihhg1rgRmkAJgDXZjupD|French vocabulary\np:PLMlWbpYXiZxFf7v8RFSjfcpaGbixiQoFq|French phrasebook";

    private static String learnLang(String l) {
        if (!LEARN.containsKey(l)) throw ApiException.bad("BAD_LANG", "Learning channels exist for " + String.join(", ", LEARN.keySet()));
        return l;
    }

    public Map<String, Object> learnView() {
        Map<String, String> m = new LinkedHashMap<>();
        LEARN.keySet().forEach(l -> m.put(l, get("radio.learn." + l)));
        return Map.of("keySet", keySet(), "texts", m, "names", LEARN);
    }

    public Map<String, Object> saveLearn(String l, String text, String by) {
        learnLang(l);
        List<RadioRules.Item> items = RadioRules.parseLinks(text).stream().filter(i -> !i.kind().equals("stream")).toList();
        put("radio.learn." + l, RadioRules.store(items), by);
        ProcessLog.info(ProcessLog.JAVA, "update.learn", l + " (" + LEARN.get(l) + "): " + items.size() + " YouTube link(s) by " + by);
        return Map.of("lang", l, "count", items.size(), "text", get("radio.learn." + l));
    }

    /** The lessons of ONE language: the admin's links (French: the built-in playlists when he has none), then the daily search's. Unknown code = Spanish. */
    public List<RadioRules.Item> learn(String code) {
        String l = LEARN.containsKey(code) ? code : "es";
        String today = BusinessRules.DAY.format(BusinessRules.nowIndia(clock));
        if (!apiKey.isEmpty() && RadioRules.searchDue(get("radio.lsearched." + l), today)) CompletableFuture.runAsync(() -> learnSearch(l));
        String links = get("radio.learn." + l);
        List<RadioRules.Item> all = new java.util.ArrayList<>(RadioRules.load(links.isBlank() && l.equals("fr") ? FRENCH_DEFAULT : links));
        RadioRules.load(get("radio.lfound." + l)).stream().filter(f -> all.stream().noneMatch(o -> o.id().equals(f.id()))).forEach(all::add);
        return all.stream().map(i -> new RadioRules.Item(i.id(), i.kind(), LEARN.get(l) + " · " + (i.title().isBlank() ? "lesson" : i.title()), i.url())).toList();
    }

    void learnSearch(String l) {
        String k = "learn." + l;
        if (!searching.add(k)) return;
        try {
            String today = BusinessRules.DAY.format(BusinessRules.nowIndia(clock));
            HttpRequest r = HttpRequest.newBuilder(URI.create(RadioRules.searchPath(l, "Learn " + LEARN.get(l) + " for beginners lesson") + "&key=" + apiKey)).timeout(Duration.ofSeconds(8)).GET().build();
            HttpResponse<String> resp = http.send(r, HttpResponse.BodyHandlers.ofString());
            put("radio.lsearched." + l, today, "auto");
            if (resp.statusCode() != 200) { ProcessLog.warn(ProcessLog.JAVA, "radio.learn", l + ": YouTube answered " + resp.statusCode() + " (quota or key) - the saved list is kept"); return; }
            List<RadioRules.Item> found = RadioRules.parseSearch(resp.body());
            put("radio.lfound." + l, RadioRules.store(found), "auto");
            ProcessLog.info(ProcessLog.JAVA, "radio.learn", l + ": " + found.size() + " lesson(s) found");
        } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        catch (Exception e) { ProcessLog.warn(ProcessLog.JAVA, "radio.learn", l + ": YouTube not reachable (" + e.getClass().getSimpleName() + ")"); }
        finally { searching.remove(k); }
    }

    void search(String l) {
        if (!searching.add(l)) return;
        long t0 = System.nanoTime();
        try {
            String today = BusinessRules.DAY.format(BusinessRules.nowIndia(clock));
            HttpRequest r = HttpRequest.newBuilder(URI.create(RadioRules.searchPath(l, AirSongsRules.songsQuery(l)) + "&key=" + apiKey)).timeout(Duration.ofSeconds(8)).GET().build();
            HttpResponse<String> resp = http.send(r, HttpResponse.BodyHandlers.ofString());
            long ms = (System.nanoTime() - t0) / 1_000_000;
            put("radio.ssearched." + l, today, "auto");                                       // once a day, even when it failed (the free quota is limited)
            if (resp.statusCode() != 200) { ProcessLog.warn(ProcessLog.JAVA, "radio.songs", l + ": YouTube answered " + resp.statusCode() + " (quota or key) - the saved list is kept"); return; }
            List<RadioRules.Item> found = RadioRules.parseSearch(resp.body());
            put("radio.sfound." + l, RadioRules.store(found), "auto");
            ProcessLog.info(ProcessLog.JAVA, "radio.songs", l + ": " + found.size() + " song(s) found in " + ms + " ms");
        } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        catch (Exception e) { ProcessLog.warn(ProcessLog.JAVA, "radio.songs", l + ": YouTube not reachable (" + e.getClass().getSimpleName() + ") - the saved list is kept"); }
        finally { searching.remove(l); }
    }
}
