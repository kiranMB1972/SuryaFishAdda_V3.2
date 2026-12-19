package com.webnine.suryafishadda.voice;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.webnine.suryafishadda.domain.MenuItem;
import com.webnine.suryafishadda.service.Dto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

/**
 * Spring AI helper - the SECOND reader for spoken orders.
 * The built-in VoiceOrderParser (instant, offline) always goes first. Only when it finds no dish, and only when a
 * chat model is switched on (FISHADDA_AI=ollama with a local Ollama), the sentence is given to the model, which may
 * answer only with codes from our own menu. Every answer is checked; anything else is thrown away.
 * Off by default: nothing is loaded, no CPU or memory is used.
 */
@Service
public class AiOrderHelper {
    private static final Logger log = LoggerFactory.getLogger(AiOrderHelper.class);
    private final ObjectProvider<ChatModel> model;
    private final ObjectMapper json;
    private final com.webnine.suryafishadda.config.AsyncRunner async;

    public AiOrderHelper(ObjectProvider<ChatModel> model, ObjectMapper json, com.webnine.suryafishadda.config.AsyncRunner async) {
        this.model = model; this.json = json; this.async = async;
    }

    public boolean enabled() { return model.getIfAvailable() != null; }

    public List<Dto.OrderLine> understand(String text, String lang, Collection<MenuItem> menu) {
        ChatModel m = model.getIfAvailable();
        if (m == null || text == null || text.isBlank()) {
            com.webnine.suryafishadda.v2.processlog.ProcessLog.info("AI", "order.skipped", m == null ? "no AI model is running (the built-in reader is used)" : "nothing was heard");
            return List.of();
        }
        final long t0 = System.nanoTime();
        com.webnine.suryafishadda.v2.processlog.ProcessLog.info("AI", "order.ask", "lang=" + lang + ", " + text.length() + " characters heard");
        Map<String, MenuItem> byCode = new HashMap<>();
        StringBuilder list = new StringBuilder();
        for (MenuItem i : menu) {
            if (!i.isAvailable()) continue;
            byCode.put(i.getCode(), i);
            list.append(i.getCode()).append(": ").append(String.join(" / ",
                    i.getNames().values().stream().filter(Objects::nonNull).map(v -> v.replace('|', '/')).toList())).append('\n');
        }
        String system = "You take food orders for Surya Fish Adda, a fish restaurant. The customer spoke in language '" + lang + "'.\n"
                + "Menu (CODE: names in several languages):\n" + list
                + "Reply with ONLY a JSON array like [{\"code\":\"FISH_FRY\",\"qty\":2}] using only the codes above. "
                + "qty is 1 to 50. If no dish from the menu is asked for, reply [].";
        try {
            String answer = async.supply(() -> ChatClient.create(m).prompt().system(system).user(text).call().content())
                    .get(8, TimeUnit.SECONDS);                     // virtual thread; never keep the customer waiting long
            if (answer == null) { com.webnine.suryafishadda.v2.processlog.ProcessLog.warn("AI", "order.empty-answer", "the model gave no answer", (System.nanoTime() - t0) / 1_000_000); return List.of(); }
            int a = answer.indexOf('['), b = answer.lastIndexOf(']');
            if (a < 0 || b <= a) { com.webnine.suryafishadda.v2.processlog.ProcessLog.warn("AI", "order.not-json", "the answer had no dish list", (System.nanoTime() - t0) / 1_000_000); return List.of(); }
            List<Dto.OrderLine> out = new ArrayList<>();
            for (JsonNode n : json.readTree(answer.substring(a, b + 1))) {
                String code = n.path("code").asText("");
                int qty = n.path("qty").asInt(1);
                if (byCode.containsKey(code) && qty >= 1 && qty <= 50) out.add(new Dto.OrderLine(code, qty));
            }
            if (!out.isEmpty()) log.info("Spring AI understood \"{}\" -> {}", text, out);
            com.webnine.suryafishadda.v2.processlog.ProcessLog.info("AI", "order.understood", out.size() + " dish line(s) found", (System.nanoTime() - t0) / 1_000_000);
            return out;
        } catch (Exception e) {
            log.info("Spring AI helper skipped ({}): built-in reader result kept", e.getClass().getSimpleName());
            com.webnine.suryafishadda.v2.processlog.ProcessLog.warn("AI", "order.skipped", e.getClass().getSimpleName() + ": the built-in reader result is kept", (System.nanoTime() - t0) / 1_000_000);
            return List.of();
        }
    }
}
