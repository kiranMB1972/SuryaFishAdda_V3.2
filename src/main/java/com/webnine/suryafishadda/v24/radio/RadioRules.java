package com.webnine.suryafishadda.v24.radio;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * V2.4 microservice "devotional radio" - the plain-Java rules (no Spring, no libraries: tested with plain JUnit / javac).
 * Owner, Dec 10 2026: a radio beside the clock that plays the morning devotional songs (like the Suprabhatam South Indians play at the
 * start of the day) of the chosen language; links set by the admin, and found automatically by a YouTube search
 * "Holy devotional songs in <language>". Played ONLY through YouTube's own visible player (YouTube's rules: no hidden / audio-only player,
 * no downloading). Searches: at most once a day per language (the free API quota is 10,000 units a day, one search costs 100).
 */
public final class RadioRules {
    private RadioRules() {}

    /** One playable thing: a YouTube "video" or "playlist", or (V2.4 live radio) a "stream" = a live internet-radio station (url = its stream address). */
    public record Item(String id, String kind, String title, String url) {
        public Item { title = title == null ? "" : title; url = url == null ? "" : url; }
        public Item(String id, String kind, String title) { this(id, kind, title, ""); }
    }

    public static final int MAX_FOUND = 10, MAX_LINKS = 12, MAX_TITLE = 60;

    /** English names used in the search words (YouTube titles are mostly written in English letters). Tulu / Konkani / Sanskrit search their own name. */
    static final Map<String, String> NAMES = new LinkedHashMap<>();
    static {
        NAMES.put("kn", "Kannada"); NAMES.put("ta", "Tamil"); NAMES.put("te", "Telugu"); NAMES.put("ml", "Malayalam"); NAMES.put("hi", "Hindi");
        NAMES.put("sa", "Sanskrit"); NAMES.put("tcy", "Tulu"); NAMES.put("kok", "Konkani"); NAMES.put("ur", "Urdu"); NAMES.put("ar", "Arabic");
        NAMES.put("fa", "Persian"); NAMES.put("en", "English"); NAMES.put("es", "Spanish"); NAMES.put("fr", "French"); NAMES.put("it", "Italian"); NAMES.put("pt", "Portuguese");
    }

    public static List<String> languages() { return List.copyOf(NAMES.keySet()); }

    public static boolean known(String lang) { return lang != null && NAMES.containsKey(lang); }

    /** The owner's search words, exactly: "Holy devotional songs in <language>". */
    /** V3.1: the language's English name ("Kannada"). */
    public static String languageName(String lang) { return NAMES.getOrDefault(lang, "English"); }

    public static String query(String lang) { return "Holy devotional songs in " + NAMES.getOrDefault(lang, "English"); }

    private static final Pattern ID = Pattern.compile("^[A-Za-z0-9_-]{11}$");
    private static final Pattern LIST = Pattern.compile("^[A-Za-z0-9_-]{12,64}$");
    private static final Pattern P_LIST = Pattern.compile("[?&]list=([A-Za-z0-9_-]{12,64})");
    private static final Pattern P_V = Pattern.compile("[?&]v=([A-Za-z0-9_-]{11})");
    private static final Pattern P_SHORT = Pattern.compile("(?:youtu\\.be/|/embed/|/shorts/|/live/)([A-Za-z0-9_-]{11})");

    /**
     * One pasted link -> an Item, or null when it is not a YouTube video / playlist. Accepts watch?v=, youtu.be/, /embed/, /shorts/, /live/,
     * playlist?list=, a bare 11-character video id or a bare playlist id (PL..., OL..., RD...). Only youtube.com / youtu.be addresses are taken.
     */
    public static Item parseLink(String raw) {
        if (raw == null) return null;
        String s = raw.strip();
        if (s.isEmpty() || s.length() > 300) return null;
        if (ID.matcher(s).matches()) return new Item(s, "video", "");
        if (LIST.matcher(s).matches() && (s.startsWith("PL") || s.startsWith("OL") || s.startsWith("RD") || s.startsWith("UU"))) return new Item(s, "playlist", "");
        String low = s.toLowerCase(Locale.ROOT);
        if (!(low.startsWith("https://") || low.startsWith("http://") || low.startsWith("www.") || low.startsWith("youtu"))) return null;
        String host = low.replaceFirst("^https?://", "").replaceFirst("/.*$", "");
        if (!(host.equals("youtu.be") || host.equals("youtube.com") || host.endsWith(".youtube.com") || host.equals("youtube-nocookie.com") || host.endsWith(".youtube-nocookie.com"))) return null;
        Matcher v = P_V.matcher(s), sh = P_SHORT.matcher(s), l = P_LIST.matcher(s);
        if (v.find()) return new Item(v.group(1), "video", "");
        if (sh.find()) return new Item(sh.group(1), "video", "");
        if (l.find()) return new Item(l.group(1), "playlist", "");
        return null;
    }

    /**
     * V2.4 live radio: a pasted STREAM address of an internet-radio station (http / https, not YouTube), e.g. https://example.org/live.mp3 -> an Item
     * of kind "stream"; null for anything else. HLS playlists (.m3u8) are refused: old Edge cannot play them.
     */
    public static Item parseStream(String raw) { return parseStream(raw, false); }

    /** V4.1.4: AIR only - HLS (.m3u8) addresses are accepted too; the page plays them with a small player (hls.js, loaded only then). */
    public static Item parseStreamAir(String raw) { return parseStream(raw, true); }

    private static Item parseStream(String raw, boolean allowHls) {
        if (raw == null) return null;
        String s = raw.strip();
        if (s.length() < 12 || s.length() > 300 || s.contains(" ") || s.contains("\"") || s.contains("<")) return null;
        String low = s.toLowerCase(Locale.ROOT);
        if (!(low.startsWith("https://") || low.startsWith("http://"))) return null;
        String host = low.replaceFirst("^https?://", "").replaceFirst("[/?#:].*$", "");
        if (host.isEmpty() || !host.contains(".") || host.contains("youtube") || host.equals("youtu.be")) return null;
        if (low.contains(".m3u8") && !allowHls) return null;
        return new Item("u" + Integer.toHexString(s.hashCode()), "stream", host, s);
    }

    /** The admin's text box (one link per line, or separated by spaces / commas) -> distinct items, at most MAX_LINKS. Bad lines are skipped. */
    public static List<Item> parseLinks(String text) {
        List<Item> out = new ArrayList<>();
        if (text == null) return out;
        for (String part : text.split("[\\s,]+")) {
            Item yt = parseLink(part);
            Item it = yt != null ? yt : parseStream(part);                                  // V2.4: YouTube link, or a live station's stream address
            if (it != null && out.stream().noneMatch(o -> o.id().equals(it.id())) && out.size() < MAX_LINKS) out.add(it);
        }
        return out;
    }

    /** Items -> the text kept in one setting value ("kind:id|title" per line), always under 1000 characters. */
    public static String store(List<Item> items) {
        StringBuilder b = new StringBuilder();
        for (Item it : items) {
            String line = (it.kind().equals("playlist") ? "p:" : it.kind().equals("stream") ? "s:" : "v:") + it.id() + "|" + clean(it.title())
                    + (it.kind().equals("stream") ? "|" + it.url() : "");                  // V2.4: a station keeps its stream address
            if (b.length() + line.length() + 1 > 990) break;
            if (b.length() > 0) b.append('\n');
            b.append(line);
        }
        return b.toString();
    }

    public static List<Item> load(String stored) {
        List<Item> out = new ArrayList<>();
        if (stored == null || stored.isBlank()) return out;
        for (String line : stored.split("\n")) {
            int bar = line.indexOf('|');
            String head = bar < 0 ? line : line.substring(0, bar), title = bar < 0 ? "" : line.substring(bar + 1);
            if (head.length() < 3) continue;
            if (head.startsWith("s:")) {                                                     // V2.4: s:id|name|url
                int bar2 = title.indexOf('|');
                Item st = bar2 < 0 ? null : parseStream(title.substring(bar2 + 1));
                if (st != null) out.add(new Item(head.substring(2), "stream", title.substring(0, bar2), st.url()));
                continue;
            }
            String kind = head.startsWith("p:") ? "playlist" : "video", id = head.substring(2);
            if (kind.equals("video") ? ID.matcher(id).matches() : LIST.matcher(id).matches()) out.add(new Item(id, kind, title));
        }
        return out;
    }

    public static String clean(String t) {
        String s = t == null ? "" : t.replaceAll("[\\r\\n|]+", " ").strip();
        return s.length() > MAX_TITLE ? s.substring(0, MAX_TITLE - 1) + "…" : s;
    }

    private static final Pattern ITEM_VIDEO = Pattern.compile("\"videoId\"\\s*:\\s*\"([A-Za-z0-9_-]{11})\"");
    private static final Pattern ITEM_TITLE = Pattern.compile("\"title\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");

    /**
     * The YouTube Data API v3 search answer (JSON text) -> the videos in it, in order, at most MAX_FOUND. Small and tolerant on purpose
     * (no JSON library needed): each result is cut at its "youtube#searchResult" marker and its videoId + snippet title are read.
     * Broken or empty text gives an empty list, never an exception.
     */
    public static List<Item> parseSearch(String json) {
        List<Item> out = new ArrayList<>();
        if (json == null || json.isBlank()) return out;
        String[] parts = json.split("\"youtube#searchResult\"");
        for (int i = 1; i < parts.length && out.size() < MAX_FOUND; i++) {
            Matcher v = ITEM_VIDEO.matcher(parts[i]), t = ITEM_TITLE.matcher(parts[i]);
            if (!v.find()) continue;
            String id = v.group(1);
            String title = t.find() ? unescape(t.group(1)) : "";
            if (out.stream().noneMatch(o -> o.id().equals(id))) out.add(new Item(id, "video", clean(title)));
        }
        return out;
    }

    static String unescape(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c != '\\' || i + 1 >= s.length()) { b.append(c); continue; }
            char n = s.charAt(++i);
            switch (n) {
                case 'n', 'r', 't' -> b.append(' ');
                case 'u' -> { if (i + 4 < s.length()) { try { b.append((char) Integer.parseInt(s.substring(i + 1, i + 5), 16)); i += 4; } catch (NumberFormatException e) { b.append('u'); } } }
                default -> b.append(n);
            }
        }
        return b.toString().replace("&amp;", "&").replace("&#39;", "'").replace("&quot;", "\"");
    }

    /** YouTube part of the radio: the admin's own links first, then the ticked search results; if neither, the search results (auto-pick). */
    public static List<Item> playlist(List<Item> links, List<Item> found, List<String> picked) {
        List<Item> out = new ArrayList<>(links == null ? List.of() : links);
        List<Item> f = found == null ? List.of() : found;
        List<Item> ticked = f.stream().filter(it -> picked != null && picked.contains(it.id())).toList();
        List<Item> extra = ticked.isEmpty() && out.isEmpty() ? f : ticked;
        extra.stream().filter(it -> out.stream().noneMatch(o -> o.id().equals(it.id()))).forEach(out::add);
        return out;
    }

    /** A new search is due when none was made today (dates as dd-MMM-yyyy text, India time). */
    public static boolean searchDue(String lastDay, String today) { return lastDay == null || !lastDay.equals(today); }

    /** The search address (the key is added by the caller and is never logged). Embeddable, safe-search strict, music category. */
    public static String searchPath(String lang) { return searchPath(lang, query(lang)); }

    /** V3.1: the same search with another phrase (the "YouTube songs" group asks "<Language> songs"). */
    public static String searchPath(String lang, String phrase) {
        return "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&safeSearch=strict&videoCategoryId=10&maxResults="
                + MAX_FOUND + "&q=" + java.net.URLEncoder.encode(phrase, java.nio.charset.StandardCharsets.UTF_8);
    }

    // =====================================================================================================================
    // V2.4 LIVE RADIO (owner, Dec 10 2026: "use any free tool for a LIVE radio of morning holy songs").
    // Source: Radio Browser (https://www.radio-browser.info) - a free, open, community directory of internet-radio stations; no key, no account.
    // The stations are public live broadcasts, played as SOUND ONLY by the browser's own <audio> player (no YouTube rules involved).
    // Java only asks the directory (once a day per language) and keeps the result; the stream goes straight from the station to the browser.
    // =====================================================================================================================

    /** Words the directory knows for each language, and the devotional tags to try in order. Tulu / Konkani / Sanskrit fall back to their neighbours. */
    record Plan(String language, List<String> tags, String fallbackLang) {}
    static final Map<String, Plan> PLANS = new LinkedHashMap<>();
    static {
        PLANS.put("kn", new Plan("kannada", List.of("devotional", "bhakti", "spiritual", "carnatic"), null));
        PLANS.put("ta", new Plan("tamil", List.of("devotional", "bhakti", "spiritual", "carnatic"), null));
        PLANS.put("te", new Plan("telugu", List.of("devotional", "bhakti", "spiritual", "carnatic"), null));
        PLANS.put("ml", new Plan("malayalam", List.of("devotional", "bhakti", "spiritual", "christian"), null));
        PLANS.put("hi", new Plan("hindi", List.of("bhajan", "devotional", "bhakti", "spiritual"), null));
        PLANS.put("sa", new Plan("sanskrit", List.of("mantra", "vedic", "devotional", "spiritual"), "hi"));
        PLANS.put("tcy", new Plan("tulu", List.of("devotional", "bhakti"), "kn"));
        PLANS.put("kok", new Plan("konkani", List.of("devotional", "christian", "bhakti"), "kn"));
        PLANS.put("ur", new Plan("urdu", List.of("naat", "islamic", "qawwali", "sufi"), null));
        PLANS.put("ar", new Plan("arabic", List.of("quran", "islamic"), null));
        PLANS.put("fa", new Plan("persian", List.of("islamic", "sufi", "quran"), null));
        PLANS.put("en", new Plan("english", List.of("devotional", "christian", "gospel", "spiritual"), null));
        PLANS.put("es", new Plan("spanish", List.of("catolica", "cristiana", "religious"), null));
        PLANS.put("fr", new Plan("french", List.of("chretienne", "catholique", "religious"), null));
        PLANS.put("it", new Plan("italian", List.of("cattolica", "cristiana", "religious"), null));
        PLANS.put("pt", new Plan("portuguese", List.of("catolica", "gospel", "religious"), null));
    }

    public static final int MAX_LIVE = 4;
    /** Directory servers to try when the DNS list (all.api.radio-browser.info) cannot be read. */
    public static final List<String> FALLBACK_SERVERS = List.of("de1.api.radio-browser.info", "nl1.api.radio-browser.info", "at1.api.radio-browser.info", "fi1.api.radio-browser.info");
    public static final String USER_AGENT = "SuryaFishAdda/3.2 (WebNine Technology, Kollegal)";   // the directory asks every app to name itself

    /** The search paths to try for one language, best first (the caller stops once it has MAX_LIVE stations). */
    public static List<String> livePaths(String lang) {
        List<String> out = new ArrayList<>();
        Plan p = PLANS.getOrDefault(lang, PLANS.get("en"));
        for (String t : p.tags()) out.add(path("language=" + p.language() + "&tag=" + t));
        if (p.fallbackLang() != null) out.addAll(livePaths(p.fallbackLang()));
        if (List.of("kn", "ta", "te", "ml", "hi", "sa", "tcy", "kok").contains(lang)) { out.add(path("countrycode=IN&tag=devotional")); out.add(path("countrycode=IN&tag=bhajan")); }
        return out.stream().distinct().toList();
    }

    private static String path(String q) { return "/json/stations/search?" + q + "&hidebroken=true&order=votes&reverse=true&limit=25"; }

    /** V3.1 (owner, Dec 11 2026: "remove all radio channels related to China, Japan, Korea, Pakistan, Afghanistan"): never offered, in any list. */
    public static final java.util.Set<String> BLOCKED_COUNTRIES = java.util.Set.of("CN", "JP", "KR", "KP", "PK", "AF");
    static final java.util.regex.Pattern BLOCKED_LANGS = java.util.regex.Pattern.compile("(?i)chinese|mandarin|cantonese|japanese|korean|pashto|pashtu|\\bdari\\b");

    /** Is this directory entry from (or in the language of) a blocked country? */
    static boolean blocked(Map<String, String> st) {
        return BLOCKED_COUNTRIES.contains(st.getOrDefault("countrycode", "").toUpperCase(Locale.ROOT)) || BLOCKED_LANGS.matcher(st.getOrDefault("language", "")).find();
    }

    /** Is this directory entry a station old Edge can play reliably? Online, MP3 / AAC, not HLS, no SSL error, a real http(s) address. */
    static boolean playable(Map<String, String> st) {
        String url = st.getOrDefault("url_resolved", "");
        if (url.isBlank()) url = st.getOrDefault("url", "");
        String codec = st.getOrDefault("codec", "").toUpperCase(Locale.ROOT);
        return !blocked(st) && "1".equals(st.get("lastcheckok")) && !"1".equals(st.get("hls")) && !"1".equals(st.get("ssl_error"))
                && (codec.equals("MP3") || codec.startsWith("AAC")) && parseStream(url) != null;
    }

    /** V3.2: the looser test used for AIR - the directory often leaves the codec blank / UNKNOWN for AIR streams; the address must still be a plain (non-HLS) stream. */
    static boolean playableLoose(Map<String, String> st) {
        String url = st.getOrDefault("url_resolved", "");
        if (url.isBlank()) url = st.getOrDefault("url", "");
        String codec = st.getOrDefault("codec", "").toUpperCase(Locale.ROOT);
        boolean codecOk = codec.isBlank() || codec.equals("UNKNOWN") || codec.equals("MP3") || codec.startsWith("AAC") || codec.equals("MPEG");
        boolean checked = !"0".equals(st.get("lastcheckok"));
        return !blocked(st) && checked && !"1".equals(st.get("ssl_error")) && codecOk && parseStreamAir(url) != null;   // V4.1.4: HLS allowed for AIR
    }

    /** Directory answers (JSON arrays of stations) -> the best few playable stations: https first, then most votes; one per name. */
    public static List<Item> pickStations(List<String> answers, int max) { return pickStations(answers, max, true); }

    /** sameBrandOnce = false keeps every station of a family (used by the AIR list, where all stations start with "AIR"). */
    public static List<Item> pickStations(List<String> answers, int max, boolean sameBrandOnce) { return pickStations(answers, max, sameBrandOnce, false); }

    /** loose = the V3.2 AIR test (codec may be blank / UNKNOWN). */
    public static List<Item> pickStations(List<String> answers, int max, boolean sameBrandOnce, boolean loose) {
        List<Map<String, String>> all = new ArrayList<>();
        if (answers != null) for (String a : answers) all.addAll(MiniJson.flatObjects(a));
        List<Map<String, String>> ok = all.stream().filter(loose ? RadioRules::playableLoose : RadioRules::playable).sorted((a, b) -> {
            int ha = url(a).startsWith("https") ? 0 : 1, hb = url(b).startsWith("https") ? 0 : 1;
            if (ha != hb) return ha - hb;
            return Long.compare(num(b.get("votes")) + num(b.get("clickcount")), num(a.get("votes")) + num(a.get("clickcount")));
        }).toList();
        return pick(ok, max, sameBrandOnce);
    }

    /** V3.1 (owner, Dec 11 2026: "multiple SomaFM ... keep any one best; do not repeat channels of the same beginning name / country / state"). */
    private static final java.util.Set<String> GENERIC_FIRST = java.util.Set.of("radio", "fm", "the", "all", "big", "my", "radyo", "rádio", "la", "el", "le", "i", "a", "online", "live");

    /** The brand of a station name: its first word (first two when the first is generic like "Radio"), letters and digits only, lower case. */
    public static String brand(String name) {
        String[] w = (name == null ? "" : name).toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N} ]+", " ").trim().split("\\s+");
        if (w.length == 0 || w[0].isEmpty()) return "";
        return GENERIC_FIRST.contains(w[0]) && w.length > 1 ? w[0] + " " + w[1] : w[0];
    }

    /** The best stations in order (already sorted); one per name, and - when sameBrandOnce - one per brand + country (+ state when the directory gives none of the country). */
    static List<Item> pick(List<Map<String, String>> ok, int max, boolean sameBrandOnce) {
        List<Item> out = new ArrayList<>();
        java.util.Set<String> names = new java.util.HashSet<>();
        java.util.Set<String> brands = new java.util.HashSet<>();
        for (Map<String, String> st : ok) {
            String name = clean(st.getOrDefault("name", "Radio")), key = name.toLowerCase(Locale.ROOT);
            String id = st.getOrDefault("stationuuid", "");
            if (!id.matches("[0-9a-fA-F-]{36}") || names.contains(key)) continue;
            String bk = brand(name) + "|" + st.getOrDefault("countrycode", "").toUpperCase(Locale.ROOT);
            if (sameBrandOnce && !brand(name).isEmpty() && brands.contains(bk)) continue;
            names.add(key); brands.add(bk);
            String br = st.getOrDefault("bitrate", "0");
            out.add(new Item(id, "stream", name + (num(br) > 0 ? " (" + br + " kbps)" : ""), url(st)));
            if (out.size() >= max) break;
        }
        return out;
    }

    private static String url(Map<String, String> st) { String u = st.getOrDefault("url_resolved", ""); return u.isBlank() ? st.getOrDefault("url", "") : u; }

    private static long num(String s) { try { return s == null ? 0 : Long.parseLong(s.trim()); } catch (NumberFormatException e) { return 0; } }

    /** The radio's play list: the admin's own live stations, then the live stations found, then the YouTube part. The browser plays live first. */
    public static List<Item> fullList(List<Item> adminItems, List<Item> live, List<Item> found, List<String> picked) {
        List<Item> admin = adminItems == null ? List.of() : adminItems;
        List<Item> out = new ArrayList<>(admin.stream().filter(i -> i.kind().equals("stream")).toList());
        (live == null ? List.<Item>of() : live).stream().filter(i -> out.stream().noneMatch(o -> o.url().equals(i.url()))).forEach(out::add);
        out.addAll(playlist(admin.stream().filter(i -> !i.kind().equals("stream")).toList(), found, picked));
        return out;
    }

    /** A station id that may be reported to the directory as "played" (its click counter). */
    public static boolean stationId(String id) { return id != null && id.matches("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"); }
}
