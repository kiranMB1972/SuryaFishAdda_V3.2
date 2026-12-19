package com.webnine.suryafishadda.v30.pronounce;

import com.webnine.suryafishadda.domain.AppSetting;
import com.webnine.suryafishadda.repo.AppSettingRepository;
import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.service.BusinessRules;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.Map;

/** V3.0 pronunciation rules: the admin's text per language in the existing app_setting table (key pronounce.&lt;lang&gt;), else the defaults. */
@Service
public class PronounceService {
    private static final Logger LOG = LoggerFactory.getLogger(PronounceService.class);
    private final AppSettingRepository repo;
    private final Clock clock;

    public PronounceService(AppSettingRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }

    public String text(String lang) {
        return repo.findById(PronounceRules.key(lang)).map(AppSetting::getValue).filter(v -> v != null && !v.isBlank()).orElse(PronounceRules.defaults(lang));
    }

    /** Every Latin-voice language: { lang: { word: say } } - what the browser needs (a few hundred bytes). */
    public Map<String, Map<String, String>> all() {
        Map<String, Map<String, String>> m = new LinkedHashMap<>();
        PronounceRules.LANGS.forEach(l -> m.put(l, PronounceRules.parse(text(l))));
        return m;
    }

    /** Admin view: the editable text per language. */
    public Map<String, String> texts() {
        Map<String, String> m = new LinkedHashMap<>();
        PronounceRules.LANGS.forEach(l -> m.put(l, text(l)));
        return m;
    }

    public Map<String, String> save(String lang, String text, String by) {
        if (!PronounceRules.known(lang)) throw ApiException.bad("BAD_LANG", "Pronunciation is kept for en, es, fr, it, pt");
        String stored = text == null || text.isBlank() ? PronounceRules.defaults(lang) : PronounceRules.store(PronounceRules.parse(text));
        AppSetting s = repo.findById(PronounceRules.key(lang)).orElse(new AppSetting(PronounceRules.key(lang), stored, by, null));
        s.setValue(stored); s.setUpdatedBy(by); s.setUpdatedAt(BusinessRules.stamp(clock));
        repo.save(s);
        ProcessLog.info(ProcessLog.JAVA, "update.pronounce", lang + ": " + PronounceRules.parse(stored).size() + " rule(s) by " + by);
        LOG.info("pronunciation rules saved for {} by {}", lang, by);
        return texts();
    }
}
