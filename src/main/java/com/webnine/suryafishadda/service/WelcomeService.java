package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.domain.WelcomeLine;
import com.webnine.suryafishadda.repo.WelcomeLineRepository;
import com.webnine.suryafishadda.voice.MenuCatalog;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.*;

/**
 * V1.2: the welcome speech, in the customer's chosen language.
 * Defaults below; the admin may write his own lines per language (Admin > Welcome speech), kept in welcome_line.
 * A language with no saved lines uses its default, so a customer never gets silence.
 */
@Service
public class WelcomeService {
    public static final int MAX_LINES = 10;
    public static final int MAX_CHARS = 300;

    public record Welcome(String lang, List<String> lines, boolean custom, List<String> defaults) {}

    static final Map<String, List<String>> DEFAULTS = new LinkedHashMap<>();
    static {
        DEFAULTS.put("en", List.of("Welcome to Surya Fish Adda, Kollegala.", "Fresh fish, cooked hot, only when you order.",
                "Just say what you want, in your own language.", "Your mobile number and your choice. That is all it takes.",
                "Relax. Your plate is already on its way."));
        DEFAULTS.put("kn", List.of("ಸೂರ್ಯ ಫಿಶ್ ಅಡ್ಡಾ, ಕೊಳ್ಳೇಗಾಲಕ್ಕೆ ಸುಸ್ವಾಗತ.", "ತಾಜಾ ಮೀನು, ನೀವು ಆರ್ಡರ್ ಮಾಡಿದಾಗಲೇ ಬಿಸಿಯಾಗಿ ಬೇಯಿಸಲಾಗುತ್ತದೆ.",
                "ನಿಮಗೆ ಏನು ಬೇಕು ಎಂದು ನಿಮ್ಮದೇ ಭಾಷೆಯಲ್ಲಿ ಹೇಳಿ.", "ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ನಿಮ್ಮ ಆಯ್ಕೆ. ಅಷ್ಟೇ ಸಾಕು.",
                "ನಿರಾಳವಾಗಿರಿ. ನಿಮ್ಮ ಊಟ ಈಗಾಗಲೇ ದಾರಿಯಲ್ಲಿದೆ."));
        DEFAULTS.put("ta", List.of("சூர்யா ஃபிஷ் அட்டா, கொள்ளேகாலுக்கு உங்களை வரவேற்கிறோம்.", "புதிய மீன், நீங்கள் ஆர்டர் செய்யும்போதே சூடாகச் சமைக்கப்படும்.",
                "உங்களுக்கு என்ன வேண்டும் என்று உங்கள் சொந்த மொழியிலேயே சொல்லுங்கள்.", "உங்கள் மொபைல் எண்ணும் உங்கள் தேர்வும். அவ்வளவுதான் தேவை.",
                "நிம்மதியாக இருங்கள். உங்கள் உணவு ஏற்கனவே வழியில் உள்ளது."));
        DEFAULTS.put("te", List.of("సూర్య ఫిష్ అడ్డా, కొళ్ళేగాలకు స్వాగతం.", "తాజా చేపలు, మీరు ఆర్డర్ చేసినప్పుడే వేడిగా వండుతాం.",
                "మీకు ఏమి కావాలో మీ సొంత భాషలోనే చెప్పండి.", "మీ మొబైల్ నంబర్ మరియు మీ ఎంపిక. అంతే చాలు.",
                "నిశ్చింతగా ఉండండి. మీ భోజనం ఇప్పటికే దారిలో ఉంది."));
        DEFAULTS.put("ml", List.of("സൂര്യ ഫിഷ് അഡ്ഡ, കൊള്ളേഗാലയിലേക്ക് സ്വാഗതം.", "പുതിയ മീൻ, നിങ്ങൾ ഓർഡർ ചെയ്യുമ്പോൾ മാത്രം ചൂടോടെ പാകം ചെയ്യുന്നു.",
                "നിങ്ങൾക്ക് എന്താണ് വേണ്ടതെന്ന് സ്വന്തം ഭാഷയിൽ പറയൂ.", "നിങ്ങളുടെ മൊബൈൽ നമ്പറും നിങ്ങളുടെ തിരഞ്ഞെടുപ്പും. അത്രമാത്രം മതി.",
                "സമാധാനമായിരിക്കൂ. നിങ്ങളുടെ ഭക്ഷണം ഇതിനകം വഴിയിലാണ്."));
        DEFAULTS.put("ur", List.of("سوریہ فش اڈا، کولیگالا میں خوش آمدید۔", "تازہ مچھلی، صرف آپ کے آرڈر پر گرما گرم پکائی جاتی ہے۔",
                "بس اپنی زبان میں بتائیے کہ آپ کو کیا چاہیے۔", "آپ کا موبائل نمبر اور آپ کی پسند۔ بس اتنا ہی کافی ہے۔",
                "اطمینان رکھیے۔ آپ کا کھانا راستے میں ہے۔"));
        DEFAULTS.put("ar", List.of("أهلًا بكم في سوريا فيش أدّا، كولّيغالا.", "سمك طازج، يُطهى ساخنًا فقط عندما تطلب.",
                "قل ما تريد بلغتك.", "رقم جوالك واختيارك. هذا كل ما نحتاجه.", "استرخِ. طبقك في الطريق إليك."));
        DEFAULTS.put("fa", List.of("به سوریا فیش ادا، کولگالا خوش آمدید.", "ماهی تازه، فقط وقتی سفارش می‌دهید داغ پخته می‌شود.",
                "فقط به زبان خودتان بگویید چه می‌خواهید.", "شماره موبایل و انتخاب شما. همین کافی است.", "آسوده باشید. غذای شما در راه است."));
        DEFAULTS.put("hi", List.of("सूर्या फिश अड्डा, कोल्लेगाल में आपका स्वागत है।", "ताज़ी मछली, सिर्फ़ आपके ऑर्डर पर गरमा-गरम पकाई जाती है।",
                "बस अपनी ही भाषा में बताइए कि आपको क्या चाहिए।", "आपका मोबाइल नंबर और आपकी पसंद। बस इतना ही काफ़ी है।",
                "निश्चिंत रहिए। आपकी थाली पहले ही रास्ते में है।"));
        DEFAULTS.put("sa", List.of("सूर्य फिश अड्डा, कोल्लेगाले भवतां स्वागतम्।", "नूतनः मत्स्यः, भवतः आदेशे सति एव उष्णं पच्यते।",
                "भवतः किम् इष्टम् इति स्वभाषायां वदतु।", "भवतः चलभाषासंख्या भवतः चयनं च। एतावदेव पर्याप्तम्।",
                "निश्चिन्तः भवतु। भवतः भोजनं मार्गे एव अस्ति।"));
        DEFAULTS.put("tcy", List.of("ಸೂರ್ಯ ಫಿಶ್ ಅಡ್ಡಾಗ್, ಕೊಳ್ಳೇಗಾಲಕ್ಕ್ ಸ್ವಾಗತ.", "ತಾಜಾ ಮೀನ್, ಈರ್ ಆರ್ಡರ್ ಮಲ್ತ್‌ಂಡ ಮಾತ್ರ ಬಿಸಿ ಬಿಸಿ ಮಲ್ಪುಂಡ್.",
                "ಈರ್ಗ್ ಎಂಚ ಬೋಡು ಪನ್ಪುನೆನ್ ಈರ್ನ ಸ್ವಂತ ಭಾಷೆಡ್ ಪನ್ಲೆ.", "ಈರ್ನ ಮೊಬೈಲ್ ನಂಬರ್ ಬೊಕ್ಕ ಈರ್ನ ಆಯ್ಕೆ. ಅಷ್ಟೆ ಸಾಕು.",
                "ನೆಮ್ಮದಿಡ್ ಇಲ್ಲೆ. ಈರ್ನ ಊಟ ದಾರಿಟ್ ಉಂಡು."));
        DEFAULTS.put("kok", List.of("ಸೂರ್ಯ ಫಿಶ್ ಅಡ್ಡಾಕ, ಕೊಳ್ಳೇಗಾಲಾಂತ ತುಮ್ಕಾ ಸ್ವಾಗತ.", "ತಾಜೆ ಮಾಸೊಳಿ, ತುಮಿ ಆರ್ಡರ್ ದಿಲ್ಯಾರ್ ಮಾತ್ರ ಗರಮ್ ಕರ್ತಾತ್.",
                "ತುಮ್ಕಾ ಕಿತೆಂ ಜಾಯ್ ತೆಂ ತುಮ್ಚ್ಯಾ ಸ್ವತಾಜ್ಯಾ ಭಾಸೆಂತ ಸಾಂಗಾ.", "ತುಮ್ಚೊ ಮೊಬೈಲ್ ನಂಬರ್ ಆನಿ ತುಮ್ಚಿ ಆಯ್ಕಿ. ತೆಂಚ್ ಪುರೊ.",
                "ನಿಶ್ಚಿಂತ ರಾವಾ. ತುಮ್ಚೆಂ ಜೇವಣ್ ಆಂಗಿ ವಾಟೇರ್ ಆಸ."));
        DEFAULTS.put("es", List.of("Bienvenido a Surya Fish Adda, Kollegala.", "Pescado fresco, cocinado al momento, solo cuando usted lo pide.",
                "Diga lo que desea, en su propio idioma.", "Su número de móvil y su elección. Eso es todo.", "Relájese. Su plato ya está en camino."));
        DEFAULTS.put("fr", List.of("Bienvenue à Surya Fish Adda, Kollegala.", "Du poisson frais, cuisiné bien chaud, seulement à votre commande.",
                "Dites simplement ce que vous voulez, dans votre propre langue.", "Votre numéro de mobile et votre choix. C'est tout.",
                "Détendez-vous. Votre assiette est déjà en route."));
        DEFAULTS.putAll(com.webnine.suryafishadda.v24.intlmore.MoreLanguages.WELCOME);   // V2.4: Italian, Portuguese
    }

    private final WelcomeLineRepository repo;
    private final Clock clock;

    public WelcomeService(WelcomeLineRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }

    @Transactional(readOnly = true)
    public Welcome get(String lang) {
        String l = known(lang);
        List<String> saved = repo.findByLangOrderByLineNoAsc(l).stream().map(WelcomeLine::getText).toList();
        List<String> defaults = DEFAULTS.get(l);
        return saved.isEmpty() ? new Welcome(l, defaults, false, defaults) : new Welcome(l, saved, true, defaults);
    }

    /** Replaces the admin's lines of one language. Blank lines are dropped; an empty list = back to the default. */
    @Transactional
    public Welcome save(String lang, List<String> lines, String by) {
        String l = known(lang);
        List<String> clean = new ArrayList<>();
        for (String s : lines == null ? List.<String>of() : lines) {
            String t = s == null ? "" : s.strip().replaceAll("\\s+", " ");
            if (t.isEmpty()) continue;
            if (t.length() > MAX_CHARS) throw ApiException.bad("LINE_TOO_LONG", "A line can have at most " + MAX_CHARS + " characters");
            clean.add(t);
        }
        if (clean.size() > MAX_LINES) throw ApiException.bad("TOO_MANY_LINES", "At most " + MAX_LINES + " lines");
        repo.deleteByLang(l);
        repo.flush();
        int n = 1;
        for (String t : clean) repo.save(new WelcomeLine(l, n++, t, by, BusinessRules.stamp(clock)));
        return get(l);
    }

    @Transactional
    public Welcome reset(String lang) {
        String l = known(lang);
        repo.deleteByLang(l);
        return get(l);
    }

    static String known(String lang) {
        String l = lang == null ? "en" : lang.trim().toLowerCase();
        if (!MenuCatalog.LANGS.contains(l)) throw ApiException.bad("BAD_LANG", "Unknown language: " + lang);
        return l;
    }
}
