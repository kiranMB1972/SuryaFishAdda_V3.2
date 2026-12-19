package com.webnine.suryafishadda.voice;

import java.math.BigDecimal;
import java.util.*;

/**
 * The FIRST menu of Surya Fish Adda (fish items only - condition 1).
 * Loaded into the database once (DataSeeder); after that the Owner/Admin edits prices, costs, availability and names
 * on the Admin screen. Names: first entry = the name shown on screen, the others = what customers may SAY.
 * Prices / costs below are starting placeholders - the owner sets the real ones.
 */
public final class MenuCatalog {

    public static final List<String> LANGS = List.of("kn", "ta", "te", "ml", "hi", "sa", "ur", "ar", "fa", "tcy", "kok", "en", "es", "fr", "it", "pt");   // V2.4: + Italian, Portuguese (v24/intlmore)

    public record Seed(String code, int sortOrder, BigDecimal price, BigDecimal cost, Map<String, String> names) {}

    private static Map<String, String> n(String kn, String ta, String te, String ml, String ur, String ar, String fa, String en) {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("kn", kn); m.put("ta", ta); m.put("te", te); m.put("ml", ml);
        m.put("ur", ur); m.put("ar", ar); m.put("fa", fa); m.put("en", en);
        return m;
    }

    private static BigDecimal r(int v) { return BigDecimal.valueOf(v); }

    /** V1.2: Spanish / French names (International languages). */
    static final Map<String, String[]> INTL = Map.of(
        "FISH_FRY", new String[]{"Pescado frito|pescado frita", "Poisson frit|poissons frits"},
        "FISH_CURRY", new String[]{"Curry de pescado", "Curry de poisson"},
        "FISH_BIRYANI", new String[]{"Biryani de pescado|biriyani de pescado", "Biryani de poisson"},
        "FISH_MEALS", new String[]{"Menú de pescado|thali de pescado|comida de pescado", "Repas de poisson|thali de poisson"},
        "PRAWN_FRY", new String[]{"Gambas fritas|camarones fritos|gamba frita", "Crevettes frites|crevette frite"},
        "PRAWN_CURRY", new String[]{"Curry de gambas|curry de camarones", "Curry de crevettes"},
        "CRAB_MASALA", new String[]{"Cangrejo masala|cangrejo", "Crabe masala|crabe"},
        "FISH_65", new String[]{"Pescado 65", "Poisson 65"},
        "SEER_TAWA_FRY", new String[]{"Carite a la plancha|carite", "Thazard à la plancha|thazard"},
        "MACKEREL_FRY", new String[]{"Caballa frita|caballa", "Maquereau frit|maquereau"});

    /** V1.3: Hindi dish names (Tulu and Konkani use the Kannada names - they are written in Kannada letters). */
    static final Map<String, String> HINDI = Map.of(
        "FISH_FRY", "मछली फ्राई|फिश फ्राई|तली हुई मछली",
        "FISH_CURRY", "मछली करी|फिश करी|मछली का सालन",
        "FISH_BIRYANI", "फिश बिरयानी|मछली बिरयानी",
        "FISH_MEALS", "फिश मील्स|मछली थाली|फिश थाली",
        "PRAWN_FRY", "झींगा फ्राई|प्रॉन फ्राई|प्रोन फ्राई",
        "PRAWN_CURRY", "झींगा करी|प्रॉन करी",
        "CRAB_MASALA", "केकड़ा मसाला|क्रैब मसाला|केकड़ा",
        "FISH_65", "फिश 65|फिश सिक्सटी फाइव",
        "SEER_TAWA_FRY", "सुरमई तवा फ्राई|सुरमई फ्राई|सीर फिश तवा फ्राई",
        "MACKEREL_FRY", "बांगड़ा फ्राई|बांगड़ा|मैकरल फ्राई");

    /** Adds the Spanish / French names of a code to its name map (used by the seed and to fill older databases). */
    public static Map<String, String> withIntl(String code, Map<String, String> names) {
        String[] i = INTL.get(code);
        if (i != null) { names.putIfAbsent("es", i[0]); names.putIfAbsent("fr", i[1]); }
        if (HINDI.containsKey(code)) names.putIfAbsent("hi", HINDI.get(code));
        return names;
    }

    private static Seed seed(String code, int order, BigDecimal price, BigDecimal cost, Map<String, String> names) {
        return new Seed(code, order, price, cost, withIntl(code, names));
    }

    public static List<Seed> seeds() {
        return List.of(
            seed("FISH_FRY", 1, r(120), r(60), n(
                "ಮೀನು ಫ್ರೈ|ಮೀನಿನ ಫ್ರೈ|ಫಿಶ್ ಫ್ರೈ",
                "மீன் வறுவல்|மீன் ஃப்ரை|ஃபிஷ் ஃப்ரை|மீன் பொரியல்",
                "చేప వేపుడు|చేపల వేపుడు|చేపల ఫ్రై|ఫిష్ ఫ్రై",
                "മീൻ വറുത്തത്|മീൻ ഫ്രൈ|ഫിഷ് ഫ്രൈ|മീൻ പൊരിച്ചത്",
                "مچھلی فرائی|فش فرائی|تلی ہوئی مچھلی",
                "سمك مقلي|فش فراي",
                "ماهی سرخ کرده|ماهی سرخ‌شده|فیش فرای",
                "Fish Fry|fish fried")),
            seed("FISH_CURRY", 2, r(140), r(70), n(
                "ಮೀನು ಸಾರು|ಮೀನಿನ ಸಾರು|ಮೀನು ಕರಿ|ಫಿಶ್ ಕರಿ",
                "மீன் குழம்பு|மீன் கறி|ஃபிஷ் கறி",
                "చేపల పులుసు|చేప కూర|చేపల కూర|ఫిష్ కర్రీ",
                "മീൻ കറി|ഫിഷ് കറി",
                "مچھلی کا سالن|مچھلی کری|فش کری",
                "كاري السمك|مرق السمك|فش كاري",
                "خورش ماهی|کاری ماهی|فیش کاری",
                "Fish Curry")),
            seed("FISH_BIRYANI", 3, r(180), r(90), n(
                "ಮೀನು ಬಿರಿಯಾನಿ|ಫಿಶ್ ಬಿರಿಯಾನಿ",
                "மீன் பிரியாணி|ஃபிஷ் பிரியாணி",
                "చేప బిర్యానీ|చేపల బిర్యానీ|ఫిష్ బిర్యానీ",
                "മീൻ ബിരിയാണി|ഫിഷ് ബിരിയാണി",
                "مچھلی بریانی|فش بریانی",
                "برياني السمك|برياني سمك",
                "بریانی ماهی|فیش بریانی",
                "Fish Biryani|fish biriyani")),
            seed("FISH_MEALS", 4, r(150), r(75), n(
                "ಮೀನು ಊಟ|ಫಿಶ್ ಮೀಲ್ಸ್",
                "மீன் சாப்பாடு|ஃபிஷ் மீல்ஸ்",
                "చేపల భోజనం|ఫిష్ మీల్స్",
                "മീൻ ഊണ്|മീൻ ഊൺ|ഫിഷ് മീൽസ്",
                "مچھلی تھالی|فش میلز",
                "وجبة السمك|ثالي السمك",
                "غذای ماهی|سینی ماهی",
                "Fish Meals|fish meal|fish thali")),
            seed("PRAWN_FRY", 5, r(200), r(110), n(
                "ಸೀಗಡಿ ಫ್ರೈ|ಪ್ರಾನ್ ಫ್ರೈ",
                "இறால் வறுவல்|இறால் ஃப்ரை|பிரான் ஃப்ரை",
                "రొయ్యల వేపుడు|రొయ్యల ఫ్రై|ప్రాన్ ఫ్రై",
                "ചെമ്മീൻ വറുത്തത്|ചെമ്മീൻ ഫ്രൈ|പ്രോൺ ഫ്രൈ",
                "جھینگا فرائی|پران فرائی",
                "روبيان مقلي|جمبري مقلي",
                "میگو سرخ کرده|میگو سوخاری",
                "Prawn Fry|prawns fry|prawn fried")),
            seed("PRAWN_CURRY", 6, r(220), r(120), n(
                "ಸೀಗಡಿ ಸಾರು|ಸೀಗಡಿ ಕರಿ|ಪ್ರಾನ್ ಕರಿ",
                "இறால் குழம்பு|இறால் கறி|பிரான் கறி",
                "రొయ్యల కూర|రొయ్యల పులుసు|ప్రాన్ కర్రీ",
                "ചെമ്മീൻ കറി|പ്രോൺ കറി",
                "جھینگا سالن|جھینگا کری|پران کری",
                "كاري الروبيان|كاري الجمبري",
                "خورش میگو|کاری میگو",
                "Prawn Curry|prawns curry")),
            seed("CRAB_MASALA", 7, r(250), r(140), n(
                "ಏಡಿ ಮಸಾಲ|ಕ್ರ್ಯಾಬ್ ಮಸಾಲ|ಏಡಿ",
                "நண்டு மசாலா|நண்டு",
                "పీత మసాలా|పీతల కూర|క్రాబ్ మసాలా|పీత",
                "ഞണ്ട് മസാല|ഞണ്ട് കറി|ഞണ്ട്",
                "کیکڑا مصالحہ|کریب مسالہ|کیکڑا",
                "سلطعون بالبهارات|كابوريا ماسالا|سلطعون|كابوريا",
                "خرچنگ ماسالا|خرچنگ",
                "Crab Masala|crab")),
            seed("FISH_65", 8, r(160), r(80), n(
                "ಫಿಶ್ 65|ಮೀನು 65",
                "ஃபிஷ் 65|மீன் 65",
                "ఫిష్ 65|చేప 65",
                "ഫിഷ് 65|മീൻ 65",
                "فش 65|مچھلی 65",
                "سمك 65|فش 65",
                "ماهی 65|فیش 65",
                "Fish 65|fish sixty five")),
            seed("SEER_TAWA_FRY", 9, r(260), r(150), n(
                "ಅಂಜಲ್ ತವಾ ಫ್ರೈ|ಅಂಜಲ್ ಫ್ರೈ|ಅಂಜಲ್",
                "வஞ்சிரம் தவா ஃப்ரை|வஞ்சிரம் வறுவல்|வஞ்சிரம்",
                "వంజరం తవా ఫ్రై|వంజరం వేపుడు|వంజరం",
                "നെയ്മീൻ തവ ഫ്രൈ|നെയ്മീൻ വറുത്തത്|നെയ്മീൻ",
                "سرمئی توا فرائی|سرمئی",
                "سمك الكنعد المقلي|كنعد",
                "ماهی شیر سرخ کرده|ماهی شیر|شیر ماهی",
                "Seer Fish Tawa Fry|seer fish|anjal|surmai|tawa fry")),
            seed("MACKEREL_FRY", 10, r(110), r(55), n(
                "ಬಂಗುಡೆ ಫ್ರೈ|ಬಂಗುಡೆ",
                "அயிலை மீன் வறுவல்|கானாங்கெளுத்தி வறுவல்|அயிலை|கானாங்கெளுத்தி",
                "కనగర్తల వేపుడు|కనగర్త",
                "അയല വറുത്തത്|അയല ഫ്രൈ|അയല",
                "بانگڑا فرائی|بانگڑا",
                "سمك الماكريل المقلي|ماكريل",
                "ماکرل سرخ کرده|ماکرل",
                "Mackerel Fry|bangude|bangda|mackerel"))
        );
    }

    /** Every alias of every item in every language - the parser accepts any language's name in any language session. */
    public static List<VoiceOrderParser.MenuAlias> aliasesOf(String code, Map<String, String> names) {
        List<VoiceOrderParser.MenuAlias> out = new ArrayList<>();
        names.values().forEach(v -> { for (String a : v.split("\\|")) out.add(new VoiceOrderParser.MenuAlias(code, a.trim())); });
        return out;
    }

    /** The display name (first alias) of one language, English as fallback. */
    public static String displayName(Map<String, String> names, String lang) {
        String v = names.getOrDefault(lang, names.get("en"));
        if (v == null || v.isBlank()) v = names.getOrDefault("en", "");
        return v.split("\\|")[0].trim();
    }

    private MenuCatalog() {}
}
