package com.webnine.suryafishadda.v30.pronounce;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * V3.0 microservice "pronounce" - how a Latin-letter voice must SAY local names. Plain Java rules (tested with plain JUnit).
 * Owner, Dec 11 2026: "The English pronunciation of the town Kollegala is not correct ... it sounds like spelling: Kolegla.
 * Make it sound more human, a local Kollegala accent." Kannada: ಕೊಳ್ಳೇಗಾಲ = Ko-llay-gaa-la (long "ay", long "aa", the last "la" short).
 * An English voice squeezes the written "Kollegala" into "Kolegla", so the voice is given a SOUND-ALIKE spelling instead; the screen
 * still shows the real name. The hotel admin can change every line (Admin > Pronunciation) and press Test.
 * Text form, one rule per line:  Kollegala = Kollay-gaala
 */
public final class PronounceRules {
    private PronounceRules() {}

    public static final int MAX_RULES = 30, MAX_WORD = 40;
    /** Languages read by Latin-letter voices (the Indian-script voices already say the names right in their own script). */
    public static final List<String> LANGS = List.of("en", "es", "fr", "it", "pt");

    static final Map<String, String> DEFAULTS = new LinkedHashMap<>();
    static {
        DEFAULTS.put("en", "Kollegala = Kollay-gaala\nKollegal = Kollay-gaal\nChamarajanagara = Chaamaraaja-nagara\nChamarajanagar = Chaamaraaja-nagar\nBangda = Bung-daa");
        DEFAULTS.put("es", "Kollegala = Kolle-gaala\nChamarajanagara = Chamaraja-nagara");
        DEFAULTS.put("fr", "Kollegala = Kollé-gaala\nChamarajanagara = Tchamaradja-nagara");
        DEFAULTS.put("it", "Kollegala = Kollé-gaala\nChamarajanagara = Ciamaragia-nagara");
        DEFAULTS.put("pt", "Kollegala = Kollê-gaala\nChamarajanagara = Tchamaradja-nagara");
    }

    public static boolean known(String lang) { return lang != null && LANGS.contains(lang); }

    public static String defaults(String lang) { return DEFAULTS.getOrDefault(lang, ""); }

    private static final Pattern WORD = Pattern.compile("^[\\p{L}][\\p{L}\\p{M}' .-]{0," + (MAX_WORD - 1) + "}$");

    /** The admin's text -> ordered rules (written word -> spoken form). Bad lines are skipped; at most MAX_RULES; never throws. */
    public static Map<String, String> parse(String text) {
        Map<String, String> out = new LinkedHashMap<>();
        if (text == null) return out;
        for (String line : text.split("\\r?\\n")) {
            int eq = line.indexOf('=');
            if (eq < 1) continue;
            String w = line.substring(0, eq).strip(), say = line.substring(eq + 1).strip();
            if (!WORD.matcher(w).matches() || !WORD.matcher(say).matches()) continue;
            if (out.keySet().stream().noneMatch(k -> k.equalsIgnoreCase(w)) && out.size() < MAX_RULES) out.put(w, say);
        }
        return out;
    }

    /** Rules -> the stored text (one "word = say" per line), always under 1000 characters (the setting column). */
    public static String store(Map<String, String> rules) {
        StringBuilder b = new StringBuilder();
        for (Map.Entry<String, String> e : rules.entrySet()) {
            String line = e.getKey() + " = " + e.getValue();
            if (b.length() + line.length() + 1 > 990) break;
            if (b.length() > 0) b.append('\n');
            b.append(line);
        }
        return b.toString();
    }

    /**
     * The same replacement the browser does before speaking (kept here so the rule is tested in Java too): whole words only,
     * any letter case, longest word first (so "Kollegala" wins over "Kollegal").
     */
    public static String apply(String text, Map<String, String> rules) {
        if (text == null || rules == null || rules.isEmpty()) return text;
        String s = text;
        List<String> words = rules.keySet().stream().sorted((a, b) -> b.length() - a.length()).toList();
        for (String w : words) {
            Matcher m = Pattern.compile("(?<![\\p{L}])" + Pattern.quote(w) + "(?![\\p{L}])", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE).matcher(s);
            s = m.replaceAll(Matcher.quoteReplacement(rules.get(w)));
        }
        return s;
    }

    public static String key(String lang) { return "pronounce." + lang.toLowerCase(Locale.ROOT); }
}
