package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.v24.radio.RadioRules;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * V3.0 microservice "radio dial" - the plain-Java rules (no Spring: tested with plain JUnit).
 * Owner, Dec 11 2026: "Add more and all possible online / web radio channels for all languages, including international voices too."
 * Three channel groups on the radio bar:
 *   dev   = devotional (unchanged V2.4 list: /api/v24/radio - admin links, live devotional stations, YouTube)
 *   all   = every popular live station of the chosen language (any kind: film songs, news, talk, devotional ...)
 *   world = international voices: the most popular stations of 13 world languages (no Chinese / Japanese / Korean), English stations only, Deutsche Welle pinned, plus the English service of non-English countries
 * Source: Radio Browser (radio-browser.info), free and open, no key. Java only asks the directory; the sound goes from the station
 * straight to the customer's browser (never through this server).
 */
public final class RadioDialRules {
    private RadioDialRules() {}

    public static final String DEV = "dev", ALL = "all", WORLD = "world", AIR = "air", SONGS = "songs", LEARN = "learn";   // V3.1: learn = free YouTube Spanish / French teaching   // V3.1: AIR (state-wise) and free YouTube songs
    public static final List<String> GROUPS = List.of(DEV, ALL, WORLD, AIR, SONGS, LEARN);
    public static final int MAX_ALL = 20, WORLD_PER_LANG = 8, MAX_WORLD = 72;
    /** V3.1 (owner: "Radio Doicherbella: Voice of Germany") = Deutsche Welle, pinned at the top of the international list. */
    public static final String FEATURED_NAME = "Deutsche Welle", FEATURED_LABEL = "Voice of Germany";

    /** Directory language words for the "all stations" group. Tulu / Konkani / Sanskrit add their neighbour so the list is never empty. */
    static final Map<String, List<String>> ALL_LANGS = new LinkedHashMap<>();
    static {
        ALL_LANGS.put("kn", List.of("kannada")); ALL_LANGS.put("ta", List.of("tamil")); ALL_LANGS.put("te", List.of("telugu"));
        ALL_LANGS.put("ml", List.of("malayalam")); ALL_LANGS.put("hi", List.of("hindi")); ALL_LANGS.put("sa", List.of("sanskrit", "hindi"));
        ALL_LANGS.put("tcy", List.of("tulu", "kannada")); ALL_LANGS.put("kok", List.of("konkani", "kannada")); ALL_LANGS.put("ur", List.of("urdu"));
        ALL_LANGS.put("ar", List.of("arabic")); ALL_LANGS.put("fa", List.of("persian")); ALL_LANGS.put("en", List.of("english"));
        ALL_LANGS.put("es", List.of("spanish")); ALL_LANGS.put("fr", List.of("french")); ALL_LANGS.put("it", List.of("italian")); ALL_LANGS.put("pt", List.of("portuguese"));
    }

    /** International voices: directory word -> the name shown before each station. */
    public static final Map<String, String> WORLD_LANGS = new LinkedHashMap<>();
    static {
        WORLD_LANGS.put("english", "English");   // V3.1 (owner): the international list holds ENGLISH stations only - no stations of countries that do not use English
    }

    /** V3.1 (owner: "include the English versions of the non-English countries' radio too"): the countries whose English-language service is offered, one station each. */
    public static final Map<String, String> ENGLISH_VERSIONS = new LinkedHashMap<>();
    static {
        ENGLISH_VERSIONS.put("DE", "Germany"); ENGLISH_VERSIONS.put("FR", "France"); ENGLISH_VERSIONS.put("ES", "Spain"); ENGLISH_VERSIONS.put("IT", "Italy");
        ENGLISH_VERSIONS.put("NL", "Netherlands"); ENGLISH_VERSIONS.put("RU", "Russia"); ENGLISH_VERSIONS.put("TR", "Turkey"); ENGLISH_VERSIONS.put("QA", "Qatar");
        ENGLISH_VERSIONS.put("EG", "Egypt"); ENGLISH_VERSIONS.put("BR", "Brazil"); ENGLISH_VERSIONS.put("CH", "Switzerland"); ENGLISH_VERSIONS.put("SE", "Sweden");
        ENGLISH_VERSIONS.put("PL", "Poland"); ENGLISH_VERSIONS.put("CZ", "Czechia"); ENGLISH_VERSIONS.put("RO", "Romania"); ENGLISH_VERSIONS.put("PT", "Portugal");
        ENGLISH_VERSIONS.put("AT", "Austria"); ENGLISH_VERSIONS.put("FI", "Finland"); ENGLISH_VERSIONS.put("GR", "Greece"); ENGLISH_VERSIONS.put("AE", "UAE");
        ENGLISH_VERSIONS.put("ID", "Indonesia"); ENGLISH_VERSIONS.put("VA", "Vatican");
        // V3.1 (owner: "Russian radio, French radio, Spain, Europe, St Petersburg - English version"): more of Europe, the city, and Europe as a whole
        ENGLISH_VERSIONS.put("SPB", "St Petersburg (Russia)"); ENGLISH_VERSIONS.put("EUROPE", "Europe");
        ENGLISH_VERSIONS.put("BE", "Belgium"); ENGLISH_VERSIONS.put("DK", "Denmark"); ENGLISH_VERSIONS.put("NO", "Norway"); ENGLISH_VERSIONS.put("HU", "Hungary");
        ENGLISH_VERSIONS.put("BG", "Bulgaria"); ENGLISH_VERSIONS.put("RS", "Serbia"); ENGLISH_VERSIONS.put("HR", "Croatia"); ENGLISH_VERSIONS.put("SK", "Slovakia");
        ENGLISH_VERSIONS.put("LT", "Lithuania"); ENGLISH_VERSIONS.put("LV", "Latvia"); ENGLISH_VERSIONS.put("EE", "Estonia"); ENGLISH_VERSIONS.put("UA", "Ukraine");
    }

    /** One search per country for its English-language stations (the caller asks them side by side). */
    public static Map<String, String> englishPaths() {
        Map<String, String> m = new LinkedHashMap<>();
        ENGLISH_VERSIONS.keySet().forEach(cc -> m.put(cc, path(switch (cc) {
            case "SPB" -> "language=english&countrycode=RU&state=Petersburg";           // the city: the directory's state field says "Saint Petersburg" / "St. Petersburg"
            case "EUROPE" -> "language=english&tag=europe";                              // Europe as a whole
            default -> "language=english&countrycode=" + cc;
        }, 20)));
        return m;
    }

    public static boolean group(String g) { return g != null && GROUPS.contains(g); }

    public static boolean known(String lang) { return lang != null && ALL_LANGS.containsKey(lang); }

    /** Search paths of the "all stations" group: most voted first, working stations only. */
    public static List<String> allPaths(String lang) {
        return ALL_LANGS.getOrDefault(lang, List.of("english")).stream().map(w -> path("language=" + w, 60)).toList();
    }

    /** One search path per international language (the caller asks them side by side). */
    public static Map<String, String> worldPaths() {
        Map<String, String> m = new LinkedHashMap<>();
        WORLD_LANGS.keySet().forEach(w -> m.put(w, path("language=" + w, 25)));
        return m;
    }

    /** The pinned international station: Deutsche Welle, Germany's own voice. */
    public static String featuredPath() { return path("name=" + FEATURED_NAME.replace(" ", "%20"), 25); }

    static String path(String q, int limit) { return "/json/stations/search?" + q + "&hidebroken=true&order=votes&reverse=true&limit=" + limit; }

    /** "all" group: the best playable stations of the language's answers (the V2.4 picker: https first, most liked, one per name). */
    public static List<RadioRules.Item> pickAll(List<String> answers) { return RadioRules.pickStations(answers, MAX_ALL); }

    /** "world" group: a few stations of EVERY language (so one big language never fills the list), each titled "Language · Station". */
    public static List<RadioRules.Item> pickWorld(Map<String, String> answers) { return pickWorld(answers, null); }

    /** V3.1: the pinned station first ("Voice of Germany . Deutsche Welle"), then a few of every language - and never two stations of one brand ("SomaFM ..." twice). */
    public static List<RadioRules.Item> pickWorld(Map<String, String> answers, String featuredAnswer) { return pickWorld(answers, featuredAnswer, null); }

    /** V3.1: + the English-language service of non-English countries, one each, titled "Germany (English) . DW English". */
    public static List<RadioRules.Item> pickWorld(Map<String, String> answers, String featuredAnswer, Map<String, String> englishAnswers) {
        List<RadioRules.Item> out = new ArrayList<>();
        if (featuredAnswer != null) RadioRules.pickStations(List.of(featuredAnswer), 8).stream()
                .filter(it -> RadioRules.brand(it.title()).startsWith("dw") || RadioRules.brand(it.title()).startsWith("deutsche"))
                .findFirst().ifPresent(it -> out.add(new RadioRules.Item(it.id(), it.kind(), FEATURED_LABEL + " · " + it.title(), it.url())));
        if (answers == null) return out;
        WORLD_LANGS.forEach((word, shown) -> {
            String a = answers.get(word);
            if (a == null || out.size() >= MAX_WORLD) return;
            RadioRules.pickStations(List.of(a), WORLD_PER_LANG).stream()
                    .filter(it -> out.stream().noneMatch(o -> o.url().equals(it.url()) || sameBrand(o.title(), it.title())))
                    .map(it -> new RadioRules.Item(it.id(), it.kind(), shown + " · " + it.title(), it.url()))
                    .limit(Math.max(0, MAX_WORLD - out.size()))
                    .forEach(out::add);
        });
        if (englishAnswers != null) ENGLISH_VERSIONS.forEach((cc, country) -> {                // after the languages: the English versions
            String a = englishAnswers.get(cc);
            if (a == null || out.size() >= MAX_WORLD) return;
            RadioRules.pickStations(List.of(a), 6).stream()
                    .filter(it -> out.stream().noneMatch(o -> o.url().equals(it.url()) || sameBrand(o.title(), it.title())))
                    .findFirst().ifPresent(it -> out.add(new RadioRules.Item(it.id(), it.kind(), country + " (English) · " + it.title(), it.url())));
        });
        return out;
    }

    /** Two titles ("English · SomaFM Groove Salad" / "Español · SomaFM Lush") of the same brand? The language label before the dot is ignored. */
    static boolean sameBrand(String a, String b) {
        String x = RadioRules.brand(a.substring(a.indexOf('·') + 1)), y = RadioRules.brand(b.substring(b.indexOf('·') + 1));
        return !x.isEmpty() && x.equals(y);
    }

    /** The cache key of one list (one per group, per language; the world list is the same for everybody). */
    public static String key(String group, String lang) { return WORLD.equals(group) ? WORLD : group + "." + lang.toLowerCase(Locale.ROOT); }

    /** V3.1: the AIR list is per STATE (not per language): air.karnataka */
    public static String key(String group, String lang, String state) { return AIR.equals(group) ? AIR + "." + AirSongsRules.slug(state) : key(group, lang); }

    /** A list is fresh for the day it was looked up (dates as dd-MMM-yyyy, India time). */
    public static boolean fresh(String day, String today) { return day != null && day.equals(today); }
}
