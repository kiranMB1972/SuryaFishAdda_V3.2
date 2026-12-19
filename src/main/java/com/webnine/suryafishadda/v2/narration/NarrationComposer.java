package com.webnine.suryafishadda.v2.narration;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Plain-Java core of the narration microservice: turns the menu (already in the customer's language) into the sentences the voice reads.
 * No Spring, no database - quick to unit-test.
 */
public final class NarrationComposer {
    /** One menu line as the narration needs it. */
    public record Dish(String code, String name, BigDecimal price) {}

    public record Line(String code, String text) {}

    public record Script(String lang, String intro, List<Line> items, String outro) {}

    private NarrationComposer() {}

    /** "120" for 120.00, "99.5" for 99.50. */
    static String money(BigDecimal p) {
        if (p == null) return "";
        BigDecimal s = p.stripTrailingZeros();
        return s.scale() < 0 ? s.setScale(0).toPlainString() : s.toPlainString();
    }

    public static Script compose(String lang, List<Dish> dishes, boolean withPrices) {
        NarrationTemplates.Words w = NarrationTemplates.forLang(lang);
        List<Line> lines = new ArrayList<>();
        for (Dish d : dishes) {
            if (d == null || d.name() == null || d.name().isBlank()) continue;
            String text = withPrices && d.price() != null
                    ? d.name() + ", " + w.rupees().replace("{n}", money(d.price())) + "."
                    : d.name() + ".";
            lines.add(new Line(d.code(), text));
        }
        return new Script(lang, w.intro(), lines, w.outro());
    }
}
