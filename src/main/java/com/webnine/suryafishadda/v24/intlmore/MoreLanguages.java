package com.webnine.suryafishadda.v24.intlmore;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * V2.4 microservice core (plain Java, no Spring): the two new INTERNATIONAL narration languages, Italian (it, Italy voice) and
 * Portuguese (pt, Brazil voice). Owner, Dec 10 2026: "is there another language as pleasant as French to hear - like sweet poetry
 * reading - add it too". Everything a language needs on the server lives HERE; old classes only carry one hook-up line each (marked V2.4):
 * MenuCatalog.LANGS, WelcomeService.DEFAULTS, NarrationTemplates.forLang, SocialService.MESSAGES, CreatureFactory.showpieces,
 * MenuItem.getNames, VoiceOrderParser.NUMBER_WORDS, KeyboardLayouts.latin.
 * Dish names are NOT new database columns (no schema change): they come from {@link #dishNames(String)} and fall back to English.
 */
public final class MoreLanguages {
    private MoreLanguages() {}

    public static final List<String> CODES = List.of("it", "pt");

    /** Welcome speech (shown line by line and spoken). Short, plain, warm - the same thoughts as every other language. */
    public static final Map<String, List<String>> WELCOME = Map.of(
        "it", List.of("Benvenuti da Surya Fish Adda, Kollegala.", "Pesce fresco, cucinato caldo, solo quando ordini.",
            "Basta dire cosa desideri, nella tua lingua.", "Il tuo numero di cellulare e la tua scelta. Tutto qui.",
            "Rilassati. Il tuo piatto è già in cammino."),
        "pt", List.of("Bem-vindos ao Surya Fish Adda, Kollegala.", "Peixe fresco, feito na hora, só quando você pede.",
            "É só dizer o que deseja, no seu próprio idioma.", "Seu número de celular e a sua escolha. Só isso.",
            "Fique tranquilo. Seu prato já está a caminho."));

    /** Menu narration: intro, price pattern, closing hint. */
    private static final Map<String, String[]> NARRATION = Map.of(
        "it", new String[] {"Benvenuti nella schermata degli ordini. Ecco il nostro menu.", "{n} rupie",
            "Tocca più per aggiungere un piatto, oppure premi il microfono dorato e di' il tuo ordine."},
        "pt", new String[] {"Bem-vindo à tela de pedidos. Aqui está o nosso cardápio.", "{n} rúpias",
            "Toque em mais para adicionar um prato, ou aperte o microfone dourado e diga o seu pedido."});

    public static final Map<String, String> SHARE_MESSAGE = Map.of(
        "it", "Pesce fresco da Surya Fish Adda, Kollegala. Ordina nella tua lingua qui: {link}",
        "pt", "Peixe fresco no Surya Fish Adda, Kollegala. Peça no seu idioma aqui: {link}");

    private static final Map<String, String[]> SHOW = Map.of("it", new String[] {"Salmone", "Sgombro indiano"}, "pt", new String[] {"Salmão", "Cavala indiana"});

    /** Dish names: [Italian, Portuguese]; first name is shown, the others are what customers may SAY (separated by |). */
    private static final Map<String, String[]> DISHES = Map.ofEntries(
        Map.entry("FISH_FRY", new String[] {"Pesce fritto|pesce fritta", "Peixe frito|peixes fritos"}),
        Map.entry("FISH_CURRY", new String[] {"Curry di pesce", "Curry de peixe"}),
        Map.entry("FISH_BIRYANI", new String[] {"Biryani di pesce", "Biryani de peixe"}),
        Map.entry("FISH_MEALS", new String[] {"Menù di pesce|thali di pesce", "Refeição de peixe|thali de peixe|prato feito de peixe"}),
        Map.entry("PRAWN_FRY", new String[] {"Gamberi fritti|gambero fritto", "Camarão frito|camarões fritos"}),
        Map.entry("PRAWN_CURRY", new String[] {"Curry di gamberi", "Curry de camarão"}),
        Map.entry("CRAB_MASALA", new String[] {"Granchio masala|granchio", "Caranguejo masala|caranguejo"}),
        Map.entry("FISH_65", new String[] {"Pesce 65", "Peixe 65"}),
        Map.entry("SEER_TAWA_FRY", new String[] {"Sgombro reale alla piastra|sgombro reale", "Cavala-verdadeira na chapa|cavala na chapa"}),
        Map.entry("MACKEREL_FRY", new String[] {"Sgombro fritto|sgombro", "Cavala frita|cavala"}));

    /** Counting words the voice order parser understands (1..10). */
    public static final Map<String, String[][]> NUMBER_WORDS = Map.of(
        "it", new String[][] {{"uno", "una", "un"}, {"due"}, {"tre"}, {"quattro"}, {"cinque"}, {"sei"}, {"sette"}, {"otto"}, {"nove"}, {"dieci"}},
        "pt", new String[][] {{"um", "uma"}, {"dois", "duas"}, {"três", "tres"}, {"quatro"}, {"cinco"}, {"seis", "meia"}, {"sete"}, {"oito"}, {"nove"}, {"dez"}});

    public static final Map<String, List<String>> ACCENTS = Map.of(
        "it", List.of("à", "è", "é", "ì", "ò", "ù"),
        "pt", List.of("á", "â", "ã", "à", "ç", "é", "ê", "í", "ó", "ô", "õ", "ú"));

    public static boolean known(String lang) { return lang != null && CODES.contains(lang); }

    /** Narration words or null when the language is not one of these. */
    public static String[] narration(String lang) { return lang == null ? null : NARRATION.get(lang); }

    public static String[] showNames(String lang) { return lang == null ? null : SHOW.get(lang); }

    /** Italian / Portuguese names of a dish (empty map for an unknown code - the screen then shows the English name). */
    public static Map<String, String> dishNames(String code) {
        Map<String, String> m = new LinkedHashMap<>();
        String[] d = code == null ? null : DISHES.get(code);
        if (d != null) { m.put("it", d[0]); m.put("pt", d[1]); }
        return m;
    }
}
