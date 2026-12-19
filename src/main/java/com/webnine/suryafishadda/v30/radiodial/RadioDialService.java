package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.service.BusinessRules;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import com.webnine.suryafishadda.v24.radio.RadioRules;
import com.webnine.suryafishadda.v24.radio.RadioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

/**
 * V3.0 radio dial - finds the "all stations" and "international" channel lists, asynchronously (CompletableFuture), at most once a day
 * per list, kept in memory only (no new tables: a list is cheap to find again after a restart). Two customers asking at the same moment
 * share ONE lookup. When the directory cannot be reached, yesterday's list is kept and nothing is shown as an error to the customer.
 */
@Service
public class RadioDialService {
    private static final Logger LOG = LoggerFactory.getLogger(RadioDialService.class);
    public record Channels(String lang, String group, List<RadioRules.Item> items, String day, String source) {}
    private record Kept(String day, List<RadioRules.Item> items) {}

    private final RadioService radio;
    private final AirSongsStore store;
    private final Clock clock;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NORMAL).build();
    private final Map<String, Kept> kept = new ConcurrentHashMap<>();
    private final Map<String, CompletableFuture<List<RadioRules.Item>>> running = new ConcurrentHashMap<>();

    public RadioDialService(RadioService radio, AirSongsStore store, Clock clock) { this.radio = radio; this.store = store; this.clock = clock; }

    private String today() { return BusinessRules.DAY.format(BusinessRules.nowIndia(clock)); }

    /** The channel list of one group / language. Never fails: at worst an empty list (the radio bar then says "no stations"). */
    public CompletableFuture<Channels> channels(String lang, String group) { return channels(lang, group, null); }

    /** V3.1: state = the AIR state (default Karnataka); songs = free YouTube songs of the language; both are added to the V3.0 groups. */
    public CompletableFuture<Channels> channels(String lang, String group, String state) {
        if (!RadioDialRules.known(lang)) throw ApiException.bad("BAD_LANG", "Unknown language: " + lang);
        if (!RadioDialRules.group(group) || RadioDialRules.DEV.equals(group)) throw ApiException.bad("BAD_GROUP", "Group must be all, world, air, songs or learn (devotional: /api/v24/radio)");
        if (RadioDialRules.SONGS.equals(group)) {                                                      // YouTube songs: admin links + the daily search (kept by the store)
            List<RadioRules.Item> songs = store.songs(lang);
            ProcessLog.info(ProcessLog.JAVA, "radio.dial", "songs." + lang + ": " + songs.size() + " YouTube item(s)");
            if (songs.isEmpty()) {                                                                         // V3.2: no links and no YouTube key yet -> songs from the language's live radio, never an empty "songs" list
                ProcessLog.info(ProcessLog.JAVA, "radio.dial", "songs." + lang + ": no YouTube links yet - the language's live radio stations are used instead");
                return channels(lang, RadioDialRules.ALL, null).thenApply(c -> new Channels(lang, group, c.items().stream()
                        .map(i -> new RadioRules.Item(i.id(), i.kind(), "Songs · " + i.title(), i.url())).toList(), c.day(), c.source()));
            }
            return CompletableFuture.completedFuture(new Channels(lang, group, songs, today(), "youtube"));
        }
        if (RadioDialRules.LEARN.equals(group)) {                                                      // free YouTube Spanish / French teaching
            List<RadioRules.Item> learn = store.learn(state);                                              // state = the language code: es fr ru zh ja ko
            ProcessLog.info(ProcessLog.JAVA, "radio.dial", "learn." + state + ": " + learn.size() + " YouTube lesson item(s)");
            return CompletableFuture.completedFuture(new Channels(lang, group, learn, today(), "youtube"));
        }
        String st = RadioDialRules.AIR.equals(group) ? (AirSongsRules.state(state == null ? "" : state) == null ? AirSongsRules.HOME_STATE : AirSongsRules.state(state)) : null;
        if (st != null && !AirSongsRules.HOME_STATE.equals(st) && !AirSongsRules.hasMetros(st)) {                                      // other states: only what the admin has added
            List<RadioRules.Item> admin = StreamProbe.playable(store.airAdmin(st));   // V4.1.3
            ProcessLog.info(ProcessLog.JAVA, "radio.dial", "air." + AirSongsRules.slug(st) + ": " + admin.size() + " station(s) from the admin's list");
            return CompletableFuture.completedFuture(new Channels(lang, group, admin, today(), "admin"));
        }
        String key = RadioDialRules.key(group, lang, st), today = today();
        Kept k = kept.get(key);
        if (k != null && RadioDialRules.fresh(k.day(), today)) {
            ProcessLog.info(ProcessLog.JAVA, "radio.dial", key + ": " + k.items().size() + " station(s) from today's list");
            return CompletableFuture.completedFuture(new Channels(lang, group, withAdmin(group, st, k.items()), k.day(), "kept"));
        }
        CompletableFuture<List<RadioRules.Item>> job = running.computeIfAbsent(key, x -> CompletableFuture.supplyAsync(() -> find(group, lang, st))
                .whenComplete((r, e) -> { if (r != null && !r.isEmpty()) { kept.put(x, new Kept(today, r)); if (st != null) store.saveAirCache(st, r); } running.remove(x); }));   // kept even when the customer stopped waiting
        return job.copy().completeOnTimeout(null, 14, TimeUnit.SECONDS).handle((found, err) -> {
            Kept old = kept.get(key);
            if (found != null && !found.isEmpty()) return new Channels(lang, group, withAdmin(group, st, found), today, "directory");
            if (err != null) ProcessLog.warn(ProcessLog.JAVA, "radio.dial", key + ": lookup failed (" + err.getClass().getSimpleName() + ")");
            else if (found == null) ProcessLog.info(ProcessLog.JAVA, "radio.dial", key + ": directory slow - answered with the last list, the lookup goes on in the background");
            if (old == null && st != null) {                       // V4.1.1: after a restart / sleep use the last good list saved in the database
                List<RadioRules.Item> saved = store.airCache(st);
                if (!saved.isEmpty()) { ProcessLog.info(ProcessLog.JAVA, "radio.dial", key + ": " + saved.size() + " station(s) from the saved last-good list"); return new Channels(lang, group, withAdmin(group, st, saved), "", "saved"); }
            }
            return old == null ? new Channels(lang, group, withAdmin(group, st, List.of()), "", "none") : new Channels(lang, group, withAdmin(group, st, old.items()), old.day(), "kept-old");
        });
    }

    /** Asks the directory (the servers the V2.4 radio uses). The world group asks its 16 languages side by side. */
    /** AIR Karnataka: the admin's own stations first, then the directory's (the admin's list is never cached - a change shows at once). */
    private List<RadioRules.Item> withAdmin(String group, String st, List<RadioRules.Item> found) {
        return RadioDialRules.AIR.equals(group) ? AirSongsRules.merge(StreamProbe.playable(store.airAdmin(st)), AirSongsRules.metroOnly(found, st)) : found;   // V4.1.7: directory stations = metro cities only      // V4.1.3: the admin's own entries are checked (a web page is not a stream)
    }

    /** Admin "Find from the directory": the AIR stations of any state, right now (not cached), to review and save. */
    public List<RadioRules.Item> lookupAir(String state) { return find(RadioDialRules.AIR, "en", state); }

    List<RadioRules.Item> find(String group, String lang, String state) {
        long t0 = System.nanoTime();
        List<String> servers = radio.servers();
        List<RadioRules.Item> out;
        if (RadioDialRules.WORLD.equals(group)) {
            CompletableFuture<String> featured = CompletableFuture.supplyAsync(() -> ask(servers, RadioDialRules.featuredPath()));   // V3.1: Deutsche Welle, pinned
            Map<String, CompletableFuture<String>> english = new LinkedHashMap<>();                                          // V3.1: English versions of non-English countries
            RadioDialRules.englishPaths().forEach((cc, p) -> english.put(cc, CompletableFuture.supplyAsync(() -> ask(servers, p))));
            Map<String, CompletableFuture<String>> asks = new LinkedHashMap<>();
            RadioDialRules.worldPaths().forEach((w, p) -> asks.put(w, CompletableFuture.supplyAsync(() -> ask(servers, p))));
            Map<String, String> answers = new LinkedHashMap<>();
            asks.forEach((w, f) -> { String a = f.join(); if (a != null) answers.put(w, a); });
            Map<String, String> engAnswers = new LinkedHashMap<>();
            english.forEach((cc, f) -> { String a = f.join(); if (a != null) engAnswers.put(cc, a); });
            out = RadioDialRules.pickWorld(answers, featured.join(), engAnswers);
        } else if (RadioDialRules.AIR.equals(group)) {
            List<CompletableFuture<String>> byState = AirSongsRules.airPaths(state).stream().map(p -> CompletableFuture.supplyAsync(() -> ask(servers, p))).toList();
            List<CompletableFuture<String>> inIndia = java.util.stream.Stream.concat(AirSongsRules.airPathsIndia().stream(), AirSongsRules.metroPaths(state).stream()).map(p -> CompletableFuture.supplyAsync(() -> ask(servers, p))).toList();   // side by side
            List<String> stateAns = byState.stream().map(CompletableFuture::join).filter(a -> a != null).toList(), indiaAns = inIndia.stream().map(CompletableFuture::join).filter(a -> a != null).toList();
            out = AirSongsRules.pickAir(stateAns, indiaAns, state);
            // V3.2: say WHY a list is short (the owner's screen showed "No AIR stations" with no way to tell the cause) - read these lines in Run Anomolies / the log
            long asked = byState.size() + inIndia.size(), answered = stateAns.size() + indiaAns.size();
            long entries = java.util.stream.Stream.concat(stateAns.stream(), indiaAns.stream()).mapToLong(a -> a.split("\"stationuuid\"", -1).length - 1L).sum();
            String detail = state + ": directory answered " + answered + " of " + asked + " questions, " + entries + " entries, " + out.size() + " AIR station(s) kept"
                    + (answered == 0 ? " - NO directory server answered (internet / firewall / DNS of radio-browser.info)" : out.isEmpty() ? " - entries came but none was a plain MP3/AAC AIR stream (HLS .m3u8 streams are skipped)" : "");
            if (out.isEmpty()) ProcessLog.error(ProcessLog.JAVA, "radio.air", detail); else ProcessLog.info(ProcessLog.JAVA, "radio.air", detail);   // V4.1.3: an empty AIR list is abnormal -> Errors.log
        } else {
            List<String> answers = RadioDialRules.allPaths(lang).stream().map(p -> ask(servers, p)).filter(a -> a != null).toList();
            out = RadioDialRules.pickAll(answers);
        }
        long ms = (System.nanoTime() - t0) / 1_000_000;
        ProcessLog.info(ProcessLog.JAVA, "radio.dial", RadioDialRules.key(group, lang, state) + ": " + out.size() + " station(s) found", ms);
        LOG.info("radio dial {} {} {}: {} station(s) in {} ms", group, lang, state, out.size(), ms);
        return out;
    }

    /** One directory question; the next server when one is down. null = no server answered. */
    private String ask(List<String> servers, String path) {
        for (String h : servers) {
            try {
                HttpRequest r = HttpRequest.newBuilder(URI.create("https://" + h + path)).timeout(Duration.ofSeconds(8)).header("User-Agent", RadioRules.USER_AGENT).GET().build();
                HttpResponse<String> resp = http.send(r, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() == 200) return resp.body();
            } catch (InterruptedException e) { Thread.currentThread().interrupt(); return null; }
            catch (Exception e) { LOG.debug("radio dial: server {} not reachable ({})", h, e.getClass().getSimpleName()); }
        }
        return null;
    }
}
