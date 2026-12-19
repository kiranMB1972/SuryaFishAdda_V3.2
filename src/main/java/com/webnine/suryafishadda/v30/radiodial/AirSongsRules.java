package com.webnine.suryafishadda.v30.radiodial;

import com.webnine.suryafishadda.v24.radio.RadioRules;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * V3.1 microservice "AIR + songs" - the plain-Java rules (no Spring: tested with plain JUnit).
 * Owner, Dec 11 2026: "AIR is optional. A sub option for AIR - Mysore, Bangalore ... for Karnataka. The other states' AIR channels are admin configurable.
 * A free YouTube songs player for the chosen languages (only if YouTube is free)."
 *   air   = All India Radio, state by state: Karnataka comes from the free Radio Browser directory (and the admin may add to it);
 *           every other state holds only what the admin pastes in (name | stream address, one per line).
 *   songs = YouTube's own embedded player (free, shows its video as YouTube requires), songs of the chosen language: the admin's pasted YouTube
 *           links plus - only when a free YouTube API key is set - a search "<Language> songs", at most once a day per language.
 */
public final class AirSongsRules {
    private AirSongsRules() {}

    public static final String HOME_STATE = "Karnataka";
    /** V6.0 (owner, Dec 18 2026: "Add AIR Chennai to radio"): states always in the AIR state box, looked up in the free directory by city.
     *  Tamil Nadu shows as "Chennai" on the button (features/radio-air/airLabel.js). Other states still appear once the admin adds stations. */
    public static final List<String> ALWAYS_SHOWN = List.of(HOME_STATE, "Tamil Nadu");
    public static boolean alwaysShown(String state) { return state != null && ALWAYS_SHOWN.contains(state); }
    public static final int MAX_AIR = 12, MAX_AIR_FOUND = 30;

    /** The states and union territories the admin can configure (AIR has stations in every one). Karnataka first = the home state. */
    public static final List<String> STATES = List.of(HOME_STATE, "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
            "Himachal Pradesh", "Jharkhand", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan",
            "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
            "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry");

    /** AIR, All India Radio, Akashvani, Vividh Bharati - any letter case (the directory is asked for India only); "Air Guitar" and the like are not AIR. */
    private static final Pattern AIR_NAME = Pattern.compile("(?i)^(all\\s*india\\s*radio|akashvani|aakashvani|vividh\\s*bharati|prasar\\s*bharati|fm\\s*rainbow|rainbow\\s*(fm|kannada|kaamanbilu)|kaamanbilu|fm\\s*gold|air)\\b(?!\\s*(guitar|supply|traffic|play|force|waves?|tunes|jordan|bnb|show)).*");

    /** Words of a station name that tell its state when the directory does not (AIR names its city: "AIR Mysuru"). Lower case. */
    static final java.util.Map<String, List<String>> CITIES = new java.util.LinkedHashMap<>();
    static {
        CITIES.put("Karnataka", List.of("bengaluru", "bangalore", "mysuru", "mysore", "dharwad", "hubballi", "hubli", "kalaburagi", "gulbarga", "mangaluru", "mangalore", "hassan", "hosapete",
                "hospet", "madikeri", "karwar", "bhadravathi", "chitradurga", "shivamogga", "shimoga", "raichur", "vijayapura", "bijapur", "bidar", "ballari", "bellary", "belagavi", "belgaum",
                "kannada", "karnataka", "kodagu", "tumakuru", "mandya", "chamarajanagar", "kollegal", "udupi", "davanagere", "haveri", "gadag", "koppal", "ramanagara", "chikkamagaluru"));
        CITIES.put("Tamil Nadu", List.of("chennai", "madurai", "coimbatore", "tiruchirappalli", "trichy", "tirunelveli", "tuticorin", "thoothukudi", "salem", "nagercoil", "tamil", "kodaikanal", "udhagamandalam", "ooty"));
        CITIES.put("Kerala", List.of("thiruvananthapuram", "trivandrum", "kozhikode", "calicut", "thrissur", "kochi", "cochin", "alappuzha", "kannur", "kottayam", "devikulam", "malayalam", "kerala"));
        CITIES.put("Telangana", List.of("hyderabad", "warangal", "adilabad", "telangana"));
        CITIES.put("Andhra Pradesh", List.of("vijayawada", "visakhapatnam", "vizag", "tirupati", "kadapa", "kurnool", "anantapur", "rajahmundry", "guntur", "andhra"));
        CITIES.put("Maharashtra", List.of("mumbai", "pune", "nagpur", "aurangabad", "nashik", "kolhapur", "sangli", "ratnagiri", "marathi", "maharashtra"));
        CITIES.put("Delhi", List.of("delhi", "new delhi"));
        CITIES.put("West Bengal", List.of("kolkata", "calcutta", "siliguri", "kurseong", "bengal"));
        CITIES.put("Gujarat", List.of("ahmedabad", "rajkot", "vadodara", "baroda", "surat", "bhuj", "gujarat"));
        CITIES.put("Uttar Pradesh", List.of("lucknow", "allahabad", "prayagraj", "varanasi", "gorakhpur", "mathura", "agra", "kanpur", "uttar pradesh"));
    }

    /** V4.1.7: the metro cities whose AIR stations are shown (the owner asked for metros only). A state not in this list shows only what the admin added. Lower case. */
    static final java.util.Map<String, List<String>> METROS = new java.util.LinkedHashMap<>();
    static {
        METROS.put("Karnataka", List.of("bengaluru", "bangalore", "mysuru", "mysore", "mangaluru", "mangalore"));
        METROS.put("Tamil Nadu", List.of("chennai"));
        METROS.put("Maharashtra", List.of("mumbai", "pune"));
        METROS.put("Delhi", List.of("delhi"));
        METROS.put("West Bengal", List.of("kolkata", "calcutta"));
        METROS.put("Telangana", List.of("hyderabad"));
        METROS.put("Gujarat", List.of("ahmedabad"));
        METROS.put("Kerala", List.of("kochi", "cochin", "thiruvananthapuram", "ananthapuri", "kozhikode"));          // V5.0
        METROS.put("Andhra Pradesh", List.of("visakhapatnam", "vijayawada"));
    }
    /** Does the state show directory stations (metros only)? */
    public static boolean hasMetros(String state) { return METROS.containsKey(state == null ? HOME_STATE : state); }
    /** Keeps the stations whose name is a metro city of the state. */
    public static List<RadioRules.Item> metroOnly(List<RadioRules.Item> items, String state) {
        List<String> m = METROS.getOrDefault(state == null ? HOME_STATE : state, List.of());
        return items == null ? List.of() : items.stream().filter(it -> { String t = it.title() == null ? "" : it.title().toLowerCase(Locale.ROOT); return m.stream().anyMatch(t::contains); }).toList();
    }
    /** Directory searches by the state's metro city names (added to the AIR-name searches). */
    public static List<String> metroPaths(String state) {
        String tail = "&countrycode=IN&hidebroken=true&order=votes&reverse=true&limit=100";
        return METROS.getOrDefault(state == null ? HOME_STATE : state, List.of()).stream().map(c -> "/json/stations/search?name=" + c + tail).toList();
    }

    /** The state name as it is written in the list (case-insensitive), or null when it is not an Indian state. */
    public static String state(String s) {
        if (s == null) return null;
        String t = s.strip();
        return STATES.stream().filter(x -> x.equalsIgnoreCase(t)).findFirst().orElse(null);
    }

    /** karnataka, tamil-nadu ... (the part of the setting key, letters and digits only). */
    public static String slug(String state) {
        String s = state == null ? "" : state.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        return s.isEmpty() ? "karnataka" : s;
    }

    /** The setting key of one state's admin list. */
    public static String key(String state) { return "radio.air." + slug(state); }

    /** Is this directory name an All India Radio station? ("AIR Mysuru", "All India Radio Bengaluru", "Akashvani Dharwad", "Vividh Bharati") */
    public static boolean isAir(String name) { return name != null && AIR_NAME.matcher(name.strip()).matches(); }

    /** Directory searches for one state: the three names AIR goes by, limited to India and the state, most liked first. */
    public static List<String> airPaths(String state) {
        String st = state == null ? HOME_STATE : state;
        String tail = "&countrycode=IN&state=" + st.replace(" ", "%20") + "&hidebroken=true&order=votes&reverse=true&limit=60";
        return List.of("/json/stations/search?name=All%20India%20Radio" + tail, "/json/stations/search?name=AIR" + tail, "/json/stations/search?name=Akashvani" + tail, "/json/stations/search?name=Rainbow" + tail, "/json/stations/search?name=Vividh%20Bharati" + tail);
    }

    /** The same searches over the whole of India (many directory entries have no state): the state is then told by the city in the name. */
    public static List<String> airPathsIndia() {
        String tail = "&countrycode=IN&hidebroken=true&order=votes&reverse=true&limit=200";
        return List.of("/json/stations/search?name=All%20India%20Radio" + tail, "/json/stations/search?name=AIR" + tail, "/json/stations/search?name=Akashvani" + tail,
                "/json/stations/search?name=Vividh%20Bharati" + tail, "/json/stations/search?name=Rainbow" + tail, "/json/stations/search?name=Kaamanbilu" + tail,
                "/json/stations/search?name=Mysuru" + tail, "/json/stations/search?name=Mysore" + tail, "/json/stations/search?name=Bengaluru" + tail, "/json/stations/search?name=Bangalore" + tail);   // V4.1.5: the two home cities by name
    }

    /** Does this station name belong to the state by its city? ("AIR Mysuru" -> Karnataka) */
    public static boolean inState(String title, String state) {
        String t = title == null ? "" : title.toLowerCase(Locale.ROOT);
        return CITIES.getOrDefault(state == null ? HOME_STATE : state, List.of()).stream().anyMatch(t::contains);
    }

    /** The two kinds of answers together: the state-filtered ones (all AIR names kept) and the whole-of-India ones (kept when the name's city is in the state). */
    public static List<RadioRules.Item> pickAir(List<String> stateAnswers, List<String> indiaAnswers, String state) {
        List<RadioRules.Item> a = pickAir(stateAnswers, state);
        List<RadioRules.Item> b = RadioRules.pickStations(indiaAnswers, 600, false, true).stream()
                .filter(it -> isAir(it.title().replaceAll(" \\(\\d+ kbps\\)$", "")) && inState(it.title(), state))
                .map(it -> new RadioRules.Item(it.id(), it.kind(), label(state, it.title()), it.url())).toList();
        List<RadioRules.Item> out = new ArrayList<>(a);
        b.stream().filter(x -> out.stream().noneMatch(o -> o.url().equals(x.url()))).forEach(out::add);
        out.sort((x, y) -> x.title().compareToIgnoreCase(y.title()));
        return out.size() > MAX_AIR_FOUND ? out.subList(0, MAX_AIR_FOUND) : out;
    }

    /** The directory's answers -> AIR stations of the state (non-AIR names dropped, every AIR station kept, A to Z), titled "Karnataka · AIR Mysuru". */
    public static List<RadioRules.Item> pickAir(List<String> answers, String state) {
        return RadioRules.pickStations(answers, 400, false, true).stream()
                .filter(it -> isAir(it.title().replaceAll(" \\(\\d+ kbps\\)$", "")))
                .sorted((a, b) -> a.title().compareToIgnoreCase(b.title()))
                .limit(MAX_AIR_FOUND)
                .map(it -> new RadioRules.Item(it.id(), it.kind(), label(state, it.title()), it.url())).toList();
    }

    static String label(String state, String title) { return (state == null ? HOME_STATE : state) + " · " + title; }

    /** The admin's box: one station per line, "Name | https://stream-address" (a bare address works too: its host becomes the name). Bad lines are skipped. */
    public static List<RadioRules.Item> parseAir(String text, String state) {
        List<RadioRules.Item> out = new ArrayList<>();
        if (text == null) return out;
        for (String line : text.split("\\R")) {
            int bar = line.indexOf('|');
            String name = bar < 0 ? "" : RadioRules.clean(line.substring(0, bar)), url = (bar < 0 ? line : line.substring(bar + 1)).strip();
            RadioRules.Item it = RadioRules.parseStreamAir(url);   // V4.1.4: HLS accepted
            if (it == null || out.stream().anyMatch(o -> o.url().equals(it.url())) || out.size() >= MAX_AIR) continue;
            out.add(new RadioRules.Item(it.id(), "stream", label(state, name.isEmpty() ? it.title() : name), it.url()));
        }
        return out;
    }

    /** What is kept in one setting value (under 1000 characters): "Name|url" per line. */
    public static String storeAir(List<RadioRules.Item> items) {
        StringBuilder b = new StringBuilder();
        for (RadioRules.Item it : items) {
            String name = it.title().contains(" · ") ? it.title().substring(it.title().indexOf(" · ") + 3) : it.title();
            String line = RadioRules.clean(name) + "|" + it.url();
            if (b.length() + line.length() + 1 > 990) break;
            if (b.length() > 0) b.append('\n');
            b.append(line);
        }
        return b.toString();
    }

    /** Admin items first, then the directory's - the same address never twice. */
    public static List<RadioRules.Item> merge(List<RadioRules.Item> admin, List<RadioRules.Item> found) {
        List<RadioRules.Item> out = new ArrayList<>(admin == null ? List.of() : admin);
        if (found != null) found.stream().filter(f -> out.stream().noneMatch(o -> o.url().equals(f.url()))).forEach(out::add);
        return out;
    }

    /** The YouTube phrase of the songs group: "Kannada songs". */
    public static String songsQuery(String lang) { return RadioRules.languageName(lang) + " songs"; }
}
