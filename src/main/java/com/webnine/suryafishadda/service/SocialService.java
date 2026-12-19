package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.domain.AppSetting;
import com.webnine.suryafishadda.repo.AppSettingRepository;
import com.webnine.suryafishadda.voice.MenuCatalog;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.*;

/**
 * V1.2 - "Share" for youngsters: WhatsApp, Telegram, Instagram.
 * The app never sees or stores anyone's social login: it only builds share links and the hotel's "follow us" links.
 * Admin settings (app_setting): hotel handles, the public link to share, the auto-close time of share windows
 * (default 3 minutes) and the share message per language ({link} is replaced by the public link).
 */
@Service
public class SocialService {
    public static final List<String> KEYS = List.of("social.instagram", "social.whatsapp", "social.telegram", "share.siteUrl", "share.autoCloseMinutes");

    static final Map<String, String> MESSAGES = new LinkedHashMap<>();
    static {
        MESSAGES.put("en", "Fresh fish at Surya Fish Adda, Kollegala. Order in your own language here: {link}");
        MESSAGES.put("kn", "ಸೂರ್ಯ ಫಿಶ್ ಅಡ್ಡಾ, ಕೊಳ್ಳೇಗಾಲದಲ್ಲಿ ತಾಜಾ ಮೀನು. ನಿಮ್ಮದೇ ಭಾಷೆಯಲ್ಲಿ ಇಲ್ಲಿ ಆರ್ಡರ್ ಮಾಡಿ: {link}");
        MESSAGES.put("ta", "சூர்யா ஃபிஷ் அட்டா, கொள்ளேகாலில் புதிய மீன். உங்கள் மொழியிலேயே இங்கே ஆர்டர் செய்யுங்கள்: {link}");
        MESSAGES.put("te", "సూర్య ఫిష్ అడ్డా, కొళ్ళేగాలలో తాజా చేపలు. మీ సొంత భాషలోనే ఇక్కడ ఆర్డర్ చేయండి: {link}");
        MESSAGES.put("ml", "സൂര്യ ഫിഷ് അഡ്ഡ, കൊള്ളേഗാലയിൽ പുതിയ മീൻ. സ്വന്തം ഭാഷയിൽ ഇവിടെ ഓർഡർ ചെയ്യൂ: {link}");
        MESSAGES.put("ur", "سوریہ فش اڈا، کولیگالا میں تازہ مچھلی۔ اپنی زبان میں یہاں آرڈر کریں: {link}");
        MESSAGES.put("ar", "سمك طازج في سوريا فيش أدّا، كولّيغالا. اطلب بلغتك من هنا: {link}");
        MESSAGES.put("fa", "ماهی تازه در سوریا فیش ادا، کولگالا. به زبان خودتان اینجا سفارش دهید: {link}");
        MESSAGES.put("hi", "सूर्या फिश अड्डा, कोल्लेगाल में ताज़ी मछली। अपनी भाषा में यहाँ ऑर्डर करें: {link}");
        MESSAGES.put("sa", "सूर्य फिश अड्डा, कोल्लेगाले नूतनः मत्स्यः। स्वभाषायां अत्र आदेशं ददतु: {link}");
        MESSAGES.put("tcy", "ಸೂರ್ಯ ಫಿಶ್ ಅಡ್ಡಾ, ಕೊಳ್ಳೇಗಾಲೊಡು ತಾಜಾ ಮೀನ್. ಇಂಚ್ ನಿಮ್ಮ ಭಾಷೆಡ್ ಆರ್ಡರ್ ಮಲ್ಪುಲೆ: {link}");
        MESSAGES.put("kok", "ಸೂರ್ಯ ಫಿಶ್ ಅಡ್ಡಾ, ಕೊಳ್ಳೇಗಾಲಾಂತ ತಾಜೆ ಮಾಸೊಳಿ. ತುಮ್ಚ್ಯಾ ಭಾಸೆಂತ ಹಾಂಗಾ ಆರ್ಡರ್ ಕರಾ: {link}");
        MESSAGES.put("es", "Pescado fresco en Surya Fish Adda, Kollegala. Pida en su propio idioma aquí: {link}");
        MESSAGES.put("fr", "Du poisson frais chez Surya Fish Adda, Kollegala. Commandez dans votre langue ici : {link}");
        MESSAGES.putAll(com.webnine.suryafishadda.v24.intlmore.MoreLanguages.SHARE_MESSAGE);   // V2.4
    }

    private final AppSettingRepository repo;
    private final Clock clock;

    public SocialService(AppSettingRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }

    /** What the Share menu needs, in one language. */
    @Transactional(readOnly = true)
    public Map<String, Object> forLang(String lang) {
        String l = MenuCatalog.LANGS.contains(lang) ? lang : "en";
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("instagram", get("social.instagram", ""));
        m.put("whatsapp", get("social.whatsapp", ""));
        m.put("telegram", get("social.telegram", ""));
        m.put("siteUrl", get("share.siteUrl", ""));
        m.put("autoCloseMinutes", minutes());
        m.put("message", get("share.message." + l, MESSAGES.get(l)));
        return m;
    }

    /** Everything, for the Admin tab (defaults filled in). */
    @Transactional(readOnly = true)
    public Map<String, String> all() {
        Map<String, String> m = new LinkedHashMap<>();
        for (String k : KEYS) m.put(k, get(k, k.equals("share.autoCloseMinutes") ? "3" : ""));
        for (String l : MenuCatalog.LANGS) m.put("share.message." + l, get("share.message." + l, MESSAGES.get(l)));
        return m;
    }

    @Transactional
    public Map<String, String> save(Map<String, String> values, String by) {
        for (Map.Entry<String, String> e : values.entrySet()) {
            String k = e.getKey();
            boolean ok = KEYS.contains(k) || (k.startsWith("share.message.") && MenuCatalog.LANGS.contains(k.substring("share.message.".length())));
            if (!ok) throw ApiException.bad("BAD_SETTING", "Unknown setting: " + k);
            String v = e.getValue() == null ? "" : e.getValue().strip();
            if (v.length() > 1000) throw ApiException.bad("TOO_LONG", k + ": at most 1000 characters");
            if (k.equals("share.autoCloseMinutes")) {
                int n;
                try { n = Integer.parseInt(v.isEmpty() ? "3" : v); } catch (NumberFormatException x) { throw ApiException.bad("BAD_MINUTES", "Auto-close: minutes as a number (1 to 30)"); }
                if (n < 1 || n > 30) throw ApiException.bad("BAD_MINUTES", "Auto-close: 1 to 30 minutes");
                v = String.valueOf(n);
            }
            if (k.equals("social.whatsapp") && !v.isEmpty()) {
                String p = BusinessRules.normaliseIndianMobile(v);
                v = p != null ? p : v.replaceAll("[^0-9+]", "");
            }
            if (k.equals("social.instagram")) v = v.replaceFirst("^@", "").replaceFirst("^https?://(www\\.)?instagram\\.com/", "").replaceAll("/+$", "");
            AppSetting s = repo.findById(k).orElse(new AppSetting(k, v, by, null));
            s.setValue(v);
            s.setUpdatedBy(by);
            s.setUpdatedAt(BusinessRules.stamp(clock));
            repo.save(s);
        }
        return all();
    }

    private int minutes() {
        try { return Math.max(1, Math.min(30, Integer.parseInt(get("share.autoCloseMinutes", "3")))); } catch (NumberFormatException e) { return 3; }
    }

    private String get(String k, String dflt) {
        return repo.findById(k).map(AppSetting::getValue).filter(v -> v != null && !v.isBlank()).orElse(dflt);
    }
}
