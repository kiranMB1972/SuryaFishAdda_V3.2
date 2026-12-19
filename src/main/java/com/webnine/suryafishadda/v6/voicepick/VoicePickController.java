package com.webnine.suryafishadda.v6.voicepick;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * V6.0 microservice "voice-pick": say a language name on the Home screen ("Kannada", "Tamil" ...) and the welcome starts in it;
 * say a game's name in the Games window and it starts; say "Exit" to leave. The listening itself runs in the customer's Edge
 * (its own online speech service - nothing heavy on the server, nothing added to the zip). The server only holds the settings
 * (application.properties: fishadda.voice-pick.*) and logs what was picked.
 *   GET  /api/v6/voice-pick          -> settings + "listenNow"
 *   POST /api/v6/voice-pick/heard    {what, said, device}   (logged)
 */
@RestController
public class VoicePickController {
    private final Clock clock;
    private final boolean enabled, restDuringRush, games, hdSound;
    private final String from, to;
    private final int lock;

    public VoicePickController(Clock clock,
                               @Value("${fishadda.voice-pick.enabled:true}") boolean enabled,
                               @Value("${fishadda.voice-pick.listen-from:06:00}") String from,
                               @Value("${fishadda.voice-pick.listen-to:22:00}") String to,
                               @Value("${fishadda.voice-pick.rest-during-rush:true}") boolean restDuringRush,
                               @Value("${fishadda.voice-pick.lock-seconds:8}") int lock,
                               @Value("${fishadda.voice-pick.games:true}") boolean games,
                               @Value("${fishadda.sound.hd-default:true}") boolean hdSound) {
        this.clock = clock; this.enabled = enabled; this.from = from; this.to = to; this.restDuringRush = restDuringRush;
        this.lock = VoicePickRules.lockSeconds(lock); this.games = games; this.hdSound = hdSound;
    }

    public record Heard(String what, String said, String device) {}

    @GetMapping("/api/v6/voice-pick")
    public Map<String, Object> settings() {
        LocalTime now = LocalTime.now(clock);
        LocalTime f = VoicePickRules.time(from, LocalTime.of(6, 0)), t = VoicePickRules.time(to, LocalTime.of(22, 0));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("enabled", enabled);
        m.put("listenFrom", f.toString());
        m.put("listenTo", t.toString());
        m.put("restDuringRush", restDuringRush);
        m.put("listenNow", enabled && VoicePickRules.listeningNow(now, f, t, restDuringRush));
        m.put("lockSeconds", lock);
        m.put("games", games);
        m.put("hdSound", hdSound);
        return m;
    }

    @PostMapping("/api/v6/voice-pick/heard")
    public Map<String, Object> heard(@RequestBody Heard h) {
        String said = h.said() == null ? "" : h.said().replaceAll("[\\r\\n]", " ");
        ProcessLog.info(ProcessLog.JAVA, "voice-pick", (h.what() == null ? "?" : h.what()) + " <- \"" + (said.length() > 60 ? said.substring(0, 60) : said) + "\" on " + (h.device() == null ? "?" : h.device()));
        return Map.of("ok", true);
    }
}
