package com.webnine.suryafishadda.voice;

import java.text.Normalizer;
import java.util.*;

/**
 * Turns a spoken order ("ಎರಡು ಮೀನು ಫ್ರೈ ಮತ್ತು ಒಂದು ಮೀನು ಸಾರು", "two fish fry and one prawn curry",
 * "دو بریانی ماهی") into menu lines {code, qty}.
 *
 * Plain Java on purpose (no Spring) - fast, offline, unit-testable. Works for the 8 order languages:
 * kn, ta, te, ml, ur, ar, fa, en, and (V1.2) es, fr.
 *
 * How it works:
 *  1. normalise text (lower case, native digits -> 0-9, Arabic/Persian letter variants unified, punctuation -> space);
 *  2. find menu aliases, LONGEST first, and blank each match out so "fish 65" is never read as quantity 65
 *     and "seer fish tawa fry" never also matches "fish fry";
 *  3. for every match take the nearest quantity (digit or number word) just before it (or just after it), default 1.
 */
public final class VoiceOrderParser {

    public record MenuAlias(String code, String alias) {}
    public record Line(String code, int qty) {}

    private static final int MAX_QTY = 50;

    /** number words per language (1..10); English also accepts "a"/"an" as one. */
    private static final Map<String, String[][]> NUMBER_WORDS = new HashMap<>();
    private static final Map<String, String[][]> NORMALISED_NUMBERS = new HashMap<>();
    static {
        NUMBER_WORDS.put("en", new String[][]{{"one", "a", "an", "single"}, {"two"}, {"three"}, {"four"}, {"five"}, {"six"}, {"seven"}, {"eight"}, {"nine"}, {"ten"}});
        NUMBER_WORDS.put("kn", new String[][]{{"ಒಂದು", "ಒಂದ್"}, {"ಎರಡು", "ಎರಡ್"}, {"ಮೂರು"}, {"ನಾಲ್ಕು"}, {"ಐದು"}, {"ಆರು"}, {"ಏಳು"}, {"ಎಂಟು"}, {"ಒಂಬತ್ತು"}, {"ಹತ್ತು"}});
        NUMBER_WORDS.put("ta", new String[][]{{"ஒன்று", "ஒரு"}, {"இரண்டு", "ரெண்டு"}, {"மூன்று", "மூணு"}, {"நான்கு", "நாலு"}, {"ஐந்து", "அஞ்சு"}, {"ஆறு"}, {"ஏழு"}, {"எட்டு"}, {"ஒன்பது"}, {"பத்து"}});
        NUMBER_WORDS.put("te", new String[][]{{"ఒకటి", "ఒక"}, {"రెండు"}, {"మూడు"}, {"నాలుగు"}, {"ఐదు"}, {"ఆరు"}, {"ఏడు"}, {"ఎనిమిది"}, {"తొమ్మిది"}, {"పది"}});
        NUMBER_WORDS.put("ml", new String[][]{{"ഒന്ന്", "ഒരു"}, {"രണ്ട്", "രണ്ടു"}, {"മൂന്ന്"}, {"നാല്"}, {"അഞ്ച്"}, {"ആറ്"}, {"ഏഴ്"}, {"എട്ട്"}, {"ഒമ്പത്", "ഒൻപത്"}, {"പത്ത്"}});
        NUMBER_WORDS.put("hi", new String[][]{{"एक"}, {"दो"}, {"तीन"}, {"चार"}, {"पांच", "पाँच"}, {"छह", "छः", "छे"}, {"सात"}, {"आठ"}, {"नौ"}, {"दस"}});
        NUMBER_WORDS.put("sa", new String[][]{{"एकम्", "एकः", "एक"}, {"द्वे", "द्वौ", "द्व"}, {"त्रीणि", "त्रयः"}, {"चत्वारि", "चत्वारः"}, {"पञ्च"}, {"षट्"}, {"सप्त"}, {"अष्ट"}, {"नव"}, {"दश"}});
        NUMBER_WORDS.put("ur", new String[][]{{"ایک"}, {"دو"}, {"تین"}, {"چار"}, {"پانچ"}, {"چھ", "چھے"}, {"سات"}, {"آٹھ"}, {"نو"}, {"دس"}});
        NUMBER_WORDS.put("ar", new String[][]{{"واحد", "واحده", "واحدة"}, {"اثنين", "اثنان", "اتنين"}, {"ثلاثه", "ثلاثة", "ثلاث"}, {"اربعه", "أربعة", "اربع"}, {"خمسه", "خمسة", "خمس"}, {"سته", "ستة", "ست"}, {"سبعه", "سبعة", "سبع"}, {"ثمانيه", "ثمانية"}, {"تسعه", "تسعة"}, {"عشره", "عشرة"}});
        NUMBER_WORDS.put("fa", new String[][]{{"یک", "يك"}, {"دو"}, {"سه"}, {"چهار"}, {"پنج"}, {"شش"}, {"هفت"}, {"هشت"}, {"نه"}, {"ده"}});
        NUMBER_WORDS.put("es", new String[][]{{"uno", "una", "un"}, {"dos"}, {"tres"}, {"cuatro"}, {"cinco"}, {"seis"}, {"siete"}, {"ocho"}, {"nueve"}, {"diez"}});
        NUMBER_WORDS.put("fr", new String[][]{{"un", "une"}, {"deux"}, {"trois"}, {"quatre"}, {"cinq"}, {"six"}, {"sept"}, {"huit"}, {"neuf"}, {"dix"}});
        NUMBER_WORDS.putAll(com.webnine.suryafishadda.v24.intlmore.MoreLanguages.NUMBER_WORDS);   // V2.4: Italian, Portuguese
        NUMBER_WORDS.forEach((l, words) -> {
            String[][] n = new String[words.length][];
            for (int i = 0; i < words.length; i++) n[i] = Arrays.stream(words[i]).map(VoiceOrderParser::normalise).toArray(String[]::new);
            NORMALISED_NUMBERS.put(l, n);
        });
    }

    private final List<MenuAlias> aliases;          // already normalised, longest first

    public VoiceOrderParser(Collection<MenuAlias> menuAliases) {
        List<MenuAlias> list = new ArrayList<>();
        for (MenuAlias a : menuAliases) {
            String n = normalise(a.alias());
            if (!n.isBlank()) list.add(new MenuAlias(a.code(), n));
        }
        list.sort((x, y) -> Integer.compare(y.alias().length(), x.alias().length()));
        this.aliases = List.copyOf(list);
    }

    /** Parse one transcript. lang = kn|ta|te|ml|ur|ar|fa|en (unknown -> all number words are tried). */
    public List<Line> parse(String transcript, String lang) {
        String text = " " + normalise(transcript) + " ";
        char[] work = text.toCharArray();
        record Hit(String code, int start, int end) {}
        List<Hit> hits = new ArrayList<>();
        for (MenuAlias a : aliases) {
            String needle = a.alias();
            int from = 0;
            while (true) {
                int i = new String(work).indexOf(needle, from);
                if (i < 0) break;
                int end = i + needle.length();
                if (isBoundary(work, i - 1) && isBoundary(work, end)) {
                    hits.add(new Hit(a.code(), i, end));
                    Arrays.fill(work, i, end, '\u0001');     // blank it out (keeps positions)
                }
                from = end;
            }
        }
        hits.sort(Comparator.comparingInt(Hit::start));

        // tokens of what is left (positions kept) - quantity candidates
        List<int[]> qtyTokens = new ArrayList<>();       // {start, end, value}
        String rest = new String(work);
        int i = 0;
        while (i < rest.length()) {
            while (i < rest.length() && (rest.charAt(i) == ' ' || rest.charAt(i) == '\u0001')) i++;
            int s = i;
            while (i < rest.length() && rest.charAt(i) != ' ' && rest.charAt(i) != '\u0001') i++;
            if (s < i) {
                int v = quantityOf(rest.substring(s, i), lang);
                if (v > 0) qtyTokens.add(new int[]{s, i, v});
            }
        }

        Set<Integer> usedQty = new HashSet<>();
        LinkedHashMap<String, Integer> merged = new LinkedHashMap<>();
        for (int h = 0; h < hits.size(); h++) {
            Hit hit = hits.get(h);
            int prevEnd = h == 0 ? 0 : hits.get(h - 1).end();
            int nextStart = h + 1 < hits.size() ? hits.get(h + 1).start() : rest.length();
            int qty = 0;
            // nearest quantity BEFORE the item (after the previous item)
            for (int q = qtyTokens.size() - 1; q >= 0; q--) {
                int[] t = qtyTokens.get(q);
                if (t[1] <= hit.start() && t[0] >= prevEnd && !usedQty.contains(q)) { qty = t[2]; usedQty.add(q); break; }
            }
            // else a quantity right AFTER it ("fish fry two") when no item follows before it
            if (qty == 0) {
                for (int q = 0; q < qtyTokens.size(); q++) {
                    int[] t = qtyTokens.get(q);
                    // only for the LAST item: in "fish fry two prawn curry" the "two" belongs to prawn curry (number-first speech)
                    if (h + 1 == hits.size() && t[0] >= hit.end() && t[1] <= nextStart && !usedQty.contains(q)) { qty = t[2]; usedQty.add(q); break; }
                }
            }
            if (qty == 0) qty = 1;
            merged.merge(hit.code(), Math.min(qty, MAX_QTY), (a, b) -> Math.min(a + b, MAX_QTY));
        }
        List<Line> out = new ArrayList<>();
        merged.forEach((c, q) -> out.add(new Line(c, q)));
        return out;
    }

    private static boolean isBoundary(char[] w, int idx) {
        if (idx < 0 || idx >= w.length) return true;
        return w[idx] == ' ' || w[idx] == '\u0001';
    }

    /** digits ("2", "١٢") or a number word of the language (prefix match for the agglutinative South Indian languages). */
    static int quantityOf(String token, String lang) {
        if (token.chars().allMatch(Character::isDigit)) {
            try { int v = Integer.parseInt(token); return v >= 1 && v <= MAX_QTY ? v : 0; } catch (NumberFormatException e) { return 0; }
        }
        List<String> langs = lang != null && NUMBER_WORDS.containsKey(lang) ? List.of(lang) : new ArrayList<>(NUMBER_WORDS.keySet());
        boolean prefixOk = Set.of("kn", "ta", "te", "ml").contains(lang);
        for (String l : langs) {
            String[][] words = NORMALISED_NUMBERS.get(l);
            for (int n = 0; n < words.length; n++) {
                for (String nw : words[n]) {
                    if (token.equals(nw)) return n + 1;
                    if (prefixOk && nw.length() >= 3 && token.startsWith(nw)) return n + 1;
                }
            }
        }
        return 0;
    }

    /**
     * V1.2 "Did you mean...?": when no dish was found, the menu codes whose names come closest to what was heard
     * (Levenshtein similarity of each alias against every same-length word window of the text), best first.
     */
    public List<String> suggest(String transcript, int max) {
        String[] words = normalise(transcript).split(" ");
        if (words.length == 0 || words[0].isEmpty()) return List.of();
        Map<String, Double> best = new HashMap<>();
        for (MenuAlias a : aliases) {
            int n = a.alias().split(" ").length;
            for (int i = 0; i + n <= words.length || (i == 0 && words.length < n); i++) {
                String window = String.join(" ", Arrays.copyOfRange(words, i, Math.min(words.length, i + n)));
                double sim = similarity(window, a.alias());
                best.merge(a.code(), sim, Math::max);
                if (words.length < n) break;
            }
        }
        return best.entrySet().stream()
                .filter(e -> e.getValue() >= 0.5)
                .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
                .limit(max)
                .map(Map.Entry::getKey)
                .toList();
    }

    static double similarity(String a, String b) {
        int max = Math.max(a.length(), b.length());
        return max == 0 ? 1 : 1.0 - (double) levenshtein(a, b) / max;
    }

    static int levenshtein(String a, String b) {
        int[] prev = new int[b.length() + 1], cur = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) prev[j] = j;
        for (int i = 1; i <= a.length(); i++) {
            cur[0] = i;
            for (int j = 1; j <= b.length(); j++)
                cur[j] = Math.min(Math.min(cur[j - 1] + 1, prev[j] + 1), prev[j - 1] + (a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1));
            int[] t = prev; prev = cur; cur = t;
        }
        return prev[b.length()];
    }

    /** Lower case, native digits -> ASCII, Arabic/Persian/Urdu letter variants unified, diacritics and punctuation removed. */
    public static String normalise(String s) {
        if (s == null) return "";
        String t = Normalizer.normalize(s, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
        StringBuilder b = new StringBuilder(t.length());
        for (int i = 0; i < t.length(); i++) {
            char c = t.charAt(i);
            if (Character.isDigit(c) && c > '9') { b.append((char) ('0' + Character.digit(c, 10))); continue; }   // Kannada/Tamil/Arabic/Persian digits
            if (c >= 'ً' && c <= 'ْ') continue;                 // Arabic tashkeel
            switch (c) {
                case 'أ', 'إ', 'آ', 'ٱ' -> { b.append('ا'); continue; }
                case 'ى', 'ی', 'ے' -> { b.append('ي'); continue; }      // yeh variants
                case 'ک' -> { b.append('ك'); continue; }                  // kaf
                case 'ة' -> { b.append('ه'); continue; }                  // teh marbuta
                case 'ۀ' -> { b.append('ه'); continue; }
                case '‌', '‍', ' ' -> { b.append(' '); continue; }   // ZWNJ / ZWJ / nbsp
                default -> { }
            }
            if (Character.isLetterOrDigit(c) || Character.getType(c) == Character.NON_SPACING_MARK
                    || Character.getType(c) == Character.COMBINING_SPACING_MARK) b.append(c);
            else b.append(' ');
        }
        return b.toString().replaceAll("\\s+", " ").trim();
    }
}
