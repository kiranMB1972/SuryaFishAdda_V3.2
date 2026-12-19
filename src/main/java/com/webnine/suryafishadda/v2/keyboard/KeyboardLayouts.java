package com.webnine.suryafishadda.v2.keyboard;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Plain-Java core of the keyboard microservice. Builds, per language, (1) the phonetic typing map (type "suresh" on the English
 * keys, get the native letters) and (2) the rows of an on-screen keyboard. The browser has a small generic engine that reads this map.
 *
 * The five Indic scripts share one Unicode layout (every block lists its letters in the same order), so ONE table
 * of offsets builds Kannada, Telugu, Malayalam, Tamil and Devanagari (Hindi / Sanskrit). Tulu and Konkani use the Kannada letters.
 */
public final class KeyboardLayouts {
    /** mode: "indic" (consonant + vowel signs), "letters" (one token = one letter), "latin" (English keys, accents on screen only). */
    public record Layout(String lang, String script, String mode, boolean rtl, boolean finalVirama, String virama,
                         Map<String, String> consonants, Map<String, String[]> vowels, Map<String, String> marks,
                         List<List<String>> rows) {}

    private record Script(String name, int base, boolean tamil, boolean southern, boolean zh, boolean finalVirama) {}

    private static final Map<String, Script> SCRIPTS = Map.of(
        "kn", new Script("kannada", 0x0C80, false, true, false, true),
        "te", new Script("telugu", 0x0C00, false, true, false, true),
        "ml", new Script("malayalam", 0x0D00, false, true, true, true),
        "ta", new Script("tamil", 0x0B80, true, true, true, true),
        "hi", new Script("devanagari", 0x0900, false, false, false, false));

    private KeyboardLayouts() {}

    private static String scriptKey(String lang) {
        return switch (lang) {
            case "kn", "tcy", "kok" -> "kn";
            case "hi", "sa" -> "hi";
            case "te", "ta", "ml" -> lang;
            default -> null;
        };
    }

    public static Layout forLang(String langIn) {
        String lang = langIn == null ? "en" : langIn.toLowerCase();
        String sk = scriptKey(lang);
        if (sk != null) return indic(lang, SCRIPTS.get(sk));
        if (lang.equals("ur") || lang.equals("ar") || lang.equals("fa")) return perso(lang);
        return latin(lang);
    }

    // ------------------------------------------------------------------ Indic
    // Devanagari-order offsets of the consonants: token -> offset from the block start
    private static final Object[][] CONS = {
        {"k", 0x15}, {"kh", 0x16}, {"g", 0x17}, {"gh", 0x18}, {"Ng", 0x19},
        {"ch", 0x1A}, {"c", 0x1A}, {"chh", 0x1B}, {"Ch", 0x1B}, {"j", 0x1C}, {"z", 0x1C}, {"jh", 0x1D}, {"Ny", 0x1E},
        {"T", 0x1F}, {"Th", 0x20}, {"D", 0x21}, {"Dh", 0x22}, {"N", 0x23},
        {"t", 0x24}, {"th", 0x25}, {"d", 0x26}, {"dh", 0x27}, {"n", 0x28},
        {"p", 0x2A}, {"ph", 0x2B}, {"f", 0x2B}, {"b", 0x2C}, {"bh", 0x2D}, {"m", 0x2E},
        {"y", 0x2F}, {"r", 0x30}, {"l", 0x32}, {"L", 0x33}, {"v", 0x35}, {"w", 0x35},
        {"sh", 0x36}, {"S", 0x37}, {"Sh", 0x37}, {"s", 0x38}, {"h", 0x39}, {"q", 0x15}};

    // Tamil has no aspirated / voiced stops: they fall back to the plain letter
    private static int tamilFallback(int off) {
        return switch (off) {
            case 0x16, 0x17, 0x18 -> 0x15;
            case 0x1B -> 0x1A;
            case 0x1D -> 0x1C;
            case 0x20, 0x21, 0x22 -> 0x1F;
            case 0x25, 0x26, 0x27 -> 0x24;
            case 0x2B, 0x2C, 0x2D -> 0x2A;
            case 0x36 -> 0x37;          // sh -> ஷ (the common Tamil letter)
            case 0x38 -> 0x1A;          // s  -> ச  (people type s for ச)
            default -> off;
        };
    }

    private static Layout indic(String lang, Script s) {
        Map<String, String> cons = new LinkedHashMap<>();
        for (Object[] c : CONS) {
            int off = (Integer) c[1];
            if (s.tamil()) off = tamilFallback(off);
            cons.put((String) c[0], String.valueOf((char) (s.base() + off)));
        }
        String virama = String.valueOf((char) (s.base() + 0x4D));
        cons.put("x", cons.get("k") + virama + cons.get("S"));                       // क्ष / ಕ್ಷ
        if (s.zh()) cons.put("zh", String.valueOf((char) (s.base() + 0x34)));          // ழ / ഴ
        else cons.put("zh", cons.get("L"));
        if (s.zh()) cons.put("R", String.valueOf((char) (s.base() + 0x31)));           // ற / റ
        if (s.tamil()) cons.put("nz", String.valueOf((char) (s.base() + 0x29)));       // ன

        // vowels: token -> [independent letter, vowel sign]; "a" has no sign (inherent)
        Map<String, String[]> v = new LinkedHashMap<>();
        v.put("a", vw(s, 0x05, -1));
        v.put("aa", vw(s, 0x06, 0x3E)); v.put("A", v.get("aa"));
        v.put("i", vw(s, 0x07, 0x3F));
        v.put("ii", vw(s, 0x08, 0x40)); v.put("ee", v.get("ii")); v.put("I", v.get("ii"));
        v.put("u", vw(s, 0x09, 0x41));
        v.put("uu", vw(s, 0x0A, 0x42)); v.put("oo", v.get("uu")); v.put("U", v.get("uu"));
        if (s.southern()) {
            v.put("e", vw(s, 0x0E, 0x46));          // short e
            v.put("E", vw(s, 0x0F, 0x47));          // long e
            v.put("o", vw(s, 0x12, 0x4A));          // short o
            v.put("O", vw(s, 0x13, 0x4B));          // long o
        } else {
            v.put("e", vw(s, 0x0F, 0x47)); v.put("E", v.get("e"));
            v.put("o", vw(s, 0x13, 0x4B)); v.put("O", v.get("o"));
        }
        v.put("ai", vw(s, 0x10, 0x48));
        v.put("au", vw(s, 0x14, 0x4C));

        Map<String, String> marks = new LinkedHashMap<>();
        marks.put("M", s.tamil() ? cons.get("m") + virama : String.valueOf((char) (s.base() + 0x02)));   // anusvara
        marks.put("H", String.valueOf((char) (s.base() + 0x03)));                                           // visarga

        return new Layout(lang, s.name(), "indic", false, s.finalVirama(), virama, cons, v, marks, indicRows(s, cons, v, virama, marks));
    }

    private static String[] vw(Script s, int indep, int sign) {
        return new String[]{String.valueOf((char) (s.base() + indep)), sign < 0 ? "" : String.valueOf((char) (s.base() + sign))};
    }

    private static List<List<String>> indicRows(Script s, Map<String, String> cons, Map<String, String[]> v, String virama, Map<String, String> marks) {
        List<String> vowels = new ArrayList<>();
        for (String k : new String[]{"a", "aa", "i", "ii", "u", "uu", "e", "E", "ai", "o", "O", "au"}) addUnique(vowels, v.get(k)[0]);
        List<String> consonants = new ArrayList<>();
        for (Object[] c : CONS) {
            int off = (Integer) c[1];
            if (s.tamil()) off = tamilFallback(off);
            if (off == 0x19 || off == 0x1E) continue;                           // rare nasals: still typeable (Ng, Ny), left off the screen keys
            addUnique(consonants, cons.get((String) c[0]).length() == 1 ? String.valueOf((char) (s.base() + off)) : cons.get((String) c[0]));
        }
        if (s.zh()) { addUnique(consonants, cons.get("zh")); addUnique(consonants, cons.get("R")); }
        if (s.tamil()) addUnique(consonants, cons.get("nz"));
        List<String> signs = new ArrayList<>();
        for (String k : new String[]{"aa", "i", "ii", "u", "uu", "e", "E", "ai", "o", "O", "au"}) addUnique(signs, v.get(k)[1]);
        signs.add(virama);
        if (!s.tamil()) signs.add(marks.get("M"));
        signs.add(marks.get("H"));
        List<List<String>> rows = new ArrayList<>();
        rows.add(vowels);
        for (int i = 0; i < consonants.size(); i += 10) rows.add(new ArrayList<>(consonants.subList(i, Math.min(i + 10, consonants.size()))));
        rows.add(signs);
        return rows;
    }

    private static void addUnique(List<String> list, String x) { if (x != null && !x.isEmpty() && !list.contains(x)) list.add(x); }

    // ------------------------------------------------------------------ Urdu / Arabic / Persian (one token = one letter)
    private static Layout perso(String lang) {
        Map<String, String> m = new LinkedHashMap<>();
        boolean ar = lang.equals("ar");
        m.put("a", "ا"); m.put("aa", "آ"); m.put("b", "ب"); m.put("p", ar ? "ب" : "پ"); m.put("t", "ت"); m.put("th", ar ? "ث" : "ٹ");
        m.put("s", "س"); m.put("j", "ج"); m.put("ch", ar ? "ج" : "چ"); m.put("H", "ح"); m.put("kh", "خ"); m.put("d", "د");
        m.put("r", "ر"); m.put("z", "ز"); m.put("zh", ar ? "ز" : "ژ"); m.put("sh", "ش"); m.put("S", "ص"); m.put("Z", "ض"); m.put("T", "ط");
        m.put("A", "ع"); m.put("gh", "غ"); m.put("f", "ف"); m.put("q", "ق"); m.put("k", ar ? "ك" : "ک"); m.put("g", ar ? "ج" : "گ");
        m.put("l", "ل"); m.put("m", "م"); m.put("n", "ن"); m.put("v", "و"); m.put("w", "و"); m.put("u", "و"); m.put("o", "و");
        m.put("y", ar ? "ي" : "ی"); m.put("i", ar ? "ي" : "ی"); m.put("e", ar ? "ي" : "ی"); m.put("h", "ه");
        if (lang.equals("ur")) { m.put("D", "ڈ"); m.put("R", "ڑ"); m.put("N", "ں"); }
        List<String> keys = new ArrayList<>();
        for (String k : new String[]{"ا", "آ", "ب", "پ", "ت", "ٹ", "ث", "ج", "چ", "ح", "خ", "د", "ڈ", "ر", "ڑ", "ز", "ژ", "س", "ش", "ص", "ض", "ط", "ع", "غ", "ف", "ق", "ک", "ك", "گ", "ل", "م", "ن", "ں", "و", "ہ", "ه", "ی", "ي", "ے"})
            if (m.containsValue(k) || lang.equals("ur") && "ٹڈڑںہے".contains(k)) addUnique(keys, k);
        if (!lang.equals("ur")) keys.removeAll(List.of("ہ", "ے"));
        List<List<String>> rows = new ArrayList<>();
        for (int i = 0; i < keys.size(); i += 10) rows.add(new ArrayList<>(keys.subList(i, Math.min(i + 10, keys.size()))));
        return new Layout(lang, lang.equals("ur") ? "urdu" : lang.equals("ar") ? "arabic" : "persian", "letters", true, false, "", m, Map.of(), Map.of(), rows);
    }

    // ------------------------------------------------------------------ English / Spanish / French
    private static Layout latin(String lang) {
        List<String> accents = switch (lang) {
            case "es" -> List.of("á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡");
            case "fr" -> List.of("é", "è", "ê", "à", "â", "ç", "î", "ï", "ô", "û", "ù", "œ");
            default -> com.webnine.suryafishadda.v24.intlmore.MoreLanguages.ACCENTS.getOrDefault(lang, List.of());   // V2.4: Italian, Portuguese
        };
        return new Layout(lang, "latin", "latin", false, false, "", Map.of(), Map.of(), Map.of(), accents.isEmpty() ? List.of() : List.of(accents));
    }
}
