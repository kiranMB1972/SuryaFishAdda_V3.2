package com.webnine.suryafishadda.v2.aquarium;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Plain-Java core of the aquarium microservice: every dish of the menu becomes one swimming creature (a fish, a prawn or a crab),
 * so the aquarium always shows what is really on the menu. The look (shape, colour, size, speed, depth) is fixed by the dish code,
 * so a dish keeps its look every time the page opens. Drawing and movement are done in the browser.
 */
public final class CreatureFactory {
    public record Dish(String code, String name, String nameEn, BigDecimal price) {}

    /** shape: ROUND, LONG, STRIPED, PRAWN or CRAB. hue 0-359. scale 0.8-1.4. speed 0.6-1.4. band 0 (top) - 1 (bottom). */
    public record Creature(String code, String name, String nameEn, BigDecimal price, String shape, int hue, double scale, double speed, double band) {}

    /** V2.2: showpieces = the two show fish (Salmon, Bangda). They swim for looks only: no price (price is null), not on the menu, not tappable. */
    public record Scene(List<Creature> creatures, int decorFish, int bubbles, int weeds, List<Creature> showpieces) {}

    /** Names of the two show fish in the customer's language (English where this app has no sure local word). Tulu / Konkani use Kannada, Sanskrit uses Hindi. */
    private static final java.util.Map<String, String[]> SHOW_NAMES = java.util.Map.ofEntries(
            java.util.Map.entry("en", new String[] {"Salmon", "Bangda"}),
            java.util.Map.entry("kn", new String[] {"ಸಾಲ್ಮನ್", "ಬಂಗುಡೆ"}),
            java.util.Map.entry("tcy", new String[] {"ಸಾಲ್ಮನ್", "ಬಂಗುಡೆ"}),
            java.util.Map.entry("kok", new String[] {"ಸಾಲ್ಮನ್", "ಬಂಗುಡೆ"}),
            java.util.Map.entry("ta", new String[] {"சால்மன்", "கானாங்கெளுத்தி"}),
            java.util.Map.entry("te", new String[] {"సాల్మన్", "Bangda"}),
            java.util.Map.entry("ml", new String[] {"സാൽമൺ", "അയല"}),
            java.util.Map.entry("hi", new String[] {"सैल्मन", "बांगड़ा"}),
            java.util.Map.entry("sa", new String[] {"सैल्मन", "बांगड़ा"}),
            java.util.Map.entry("ur", new String[] {"سالمن", "Bangda"}),
            java.util.Map.entry("ar", new String[] {"سلمون", "Bangda"}),
            java.util.Map.entry("fa", new String[] {"سالمون", "Bangda"}),
            java.util.Map.entry("es", new String[] {"Salmón", "Bangda"}),
            java.util.Map.entry("fr", new String[] {"Saumon", "Bangda"}));

    private CreatureFactory() {}

    static String shapeOf(String nameEn) {
        String n = nameEn == null ? "" : nameEn.toLowerCase(Locale.ROOT);
        if (n.contains("prawn") || n.contains("shrimp")) return "PRAWN";
        if (n.contains("crab")) return "CRAB";
        if (n.contains("seer") || n.contains("tawa")) return "LONG";
        if (n.contains("mackerel") || n.contains("bangda") || n.contains("bangude")) return "STRIPED";
        return "ROUND";
    }

    /** 0..1 from the dish code - same dish, same number, always. */
    static double unit(String code, int salt) {
        int h = 7 + salt * 31;
        for (char c : (code == null ? "" : code).toCharArray()) h = h * 131 + c;
        h ^= (h >>> 15);
        return ((h & 0x7fffffff) % 10000) / 10000.0;
    }

    /** The two show fish. Same look every time; Salmon is the bigger, pink-orange one, Bangda the blue-green striped mackerel. */
    public static List<Creature> showpieces(String lang) {
        String[] more = com.webnine.suryafishadda.v24.intlmore.MoreLanguages.showNames(lang);   // V2.4
        String[] n = more != null ? more : SHOW_NAMES.getOrDefault(lang == null ? "en" : lang, SHOW_NAMES.get("en"));
        return List.of(
                new Creature("SHOW_SALMON", n[0], "Salmon", null, "SALMON", 8, 1.2, 0.8, 0.3),
                new Creature("SHOW_BANGDA", n[1], "Bangda", null, "BANGDA", 172, 1.1, 1.0, 0.58));
    }

    public static Scene scene(List<Dish> dishes) { return scene(dishes, "en"); }

    public static Scene scene(List<Dish> dishes, String lang) {
        List<Creature> out = new ArrayList<>();
        if (dishes == null) dishes = List.of();                    // V2.2: database down -> an empty tank, never a 500 on the order screen
        for (Dish d : dishes) {
            if (d == null || d.code() == null) continue;
            String shape = shapeOf(d.nameEn());
            double band = shape.equals("CRAB") ? 1.0 : 0.12 + unit(d.code(), 3) * 0.7;          // crabs walk on the sand
            int hue = switch (shape) { case "PRAWN" -> 14 + (int) (unit(d.code(), 1) * 14); case "CRAB" -> 5 + (int) (unit(d.code(), 1) * 12); default -> (int) (unit(d.code(), 1) * 360); };
            out.add(new Creature(d.code(), d.name(), d.nameEn(), d.price(), shape, hue,
                    round2(0.8 + unit(d.code(), 2) * 0.6), round2(0.6 + unit(d.code(), 4) * 0.8), round2(band)));
        }
        int n = out.size();
        return new Scene(out, Math.min(14, 6 + n), 26, 9, showpieces(lang));
    }

    private static double round2(double v) { return Math.round(v * 100.0) / 100.0; }
}
