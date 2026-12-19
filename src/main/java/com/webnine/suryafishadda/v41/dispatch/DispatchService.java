package com.webnine.suryafishadda.v41.dispatch;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * V4.1 the guaranteed dispatcher. enqueue() only writes a row; process() (Camel timer, every 3 s) sends due rows, fails over from channel to channel,
 * retries with back-off and finally parks a message as FAILED where the hotel admin can see and resend it. Rules decide; nothing here asks an AI.
 */
@Service
public class DispatchService {
    private final OutboxRepository repo;
    private final List<DispatchChannel> channels;
    private final Clock clock;
    private final boolean enabled;
    private volatile List<String> order;
    private final Set<String> disabled = ConcurrentHashMap.newKeySet();
    private final Map<String, Integer> failStreak = new ConcurrentHashMap<>();
    private volatile long pausedUntilMs;                    // V4.1.1: database trouble -> rest for a minute instead of failing every 3 seconds

    public DispatchService(OutboxRepository repo, List<DispatchChannel> channels, Clock clock,
                           @Value("${fishadda.dispatch.enabled:true}") boolean enabled,
                           @Value("${fishadda.dispatch.order:android,whatsapp,msg91,fast2sms,shell,email,twilio}") String order) {
        this.repo = repo; this.channels = channels; this.clock = clock; this.enabled = enabled; this.order = DispatchRules.order(order);
    }

    public boolean enabled() { return enabled; }
    private LocalDateTime now() { return LocalDateTime.now(clock); }

    /** Writes the message(s). A phone row and, when an address is given, an e-mail row. Same key twice = once. */
    public int enqueue(String kind, String phone, String email, String subject, String text, String key) {
        String k = key == null || key.isBlank() ? UUID.randomUUID().toString() : key;
        int n = 0;
        if (phone != null && !phone.isBlank() && !repo.existsByDedupeKey(k + ":p")) {
            repo.save(new OutboxMessage(UUID.randomUUID().toString(), k + ":p", DispatchRules.PHONE, kind, phone.trim(), null, DispatchRules.clip(text), now())); n++;
        }
        if (DispatchRules.looksLikeEmail(email) && !repo.existsByDedupeKey(k + ":e")) {
            repo.save(new OutboxMessage(UUID.randomUUID().toString(), k + ":e", DispatchRules.EMAIL, kind, email.trim(), subject, text == null ? "" : text, now())); n++;
        }
        if (n > 0) ProcessLog.info(ProcessLog.JAVA, "dispatch.queued", kind + " rows=" + n);
        return n;
    }

    private List<DispatchChannel> usable(String group) {
        Map<String, DispatchChannel> byName = channels.stream().collect(Collectors.toMap(DispatchChannel::name, c -> c, (a, b) -> a));
        return order.stream().map(byName::get).filter(Objects::nonNull)
                .filter(c -> c.group().equals(group) && c.ready() && !disabled.contains(c.name())).toList();
    }

    /** One round: every due row once. Called by the Camel timer; never throws. */
    public synchronized int process() {
        if (!enabled || System.currentTimeMillis() < pausedUntilMs) return 0;
        int done = 0;
        try {
            for (OutboxMessage m : repo.due(now(), PageRequest.of(0, 20))) { try { attempt(m); done++; } catch (RuntimeException e) { ProcessLog.warn(ProcessLog.JAVA, "dispatch.row", "row skipped: " + e.getMessage()); } }
        } catch (RuntimeException e) {
            pausedUntilMs = System.currentTimeMillis() + 60_000;
            ProcessLog.warn(ProcessLog.JAVA, "dispatch.round", "database problem - resting 60 s, messages stay queued: " + e.getMessage());
        }
        return done;
    }

    void attempt(OutboxMessage m) {
        List<DispatchChannel> use = usable(m.getGrp());
        if (use.isEmpty()) {               // nothing configured (development): log it like V1.2 did and finish, no retry storm
            m.setStatus(DispatchRules.SENT); m.setChannel("log-only"); m.setSentAt(now()); repo.save(m);
            ProcessLog.info(ProcessLog.JAVA, "dispatch.log-only", m.getGrp() + " " + m.getTarget() + " (no channel configured): " + m.getBody());
            return;
        }
        String last = null;
        for (DispatchChannel c : use) {
            try {
                c.send(m.getTarget(), m.getSubject(), m.getBody());
                failStreak.put(c.name(), 0);
                m.setStatus(DispatchRules.SENT); m.setChannel(c.name()); m.setAttempts(m.getAttempts() + 1); m.setSentAt(now()); m.setLastError(null); repo.save(m);
                ProcessLog.info(ProcessLog.JAVA, "dispatch.sent", c.name() + " -> " + m.getTarget() + " (" + m.getKind() + ")");
                return;
            } catch (Exception e) {
                failStreak.merge(c.name(), 1, Integer::sum);
                last = c.name() + ": " + e.getClass().getSimpleName() + " " + (e.getMessage() == null ? "" : e.getMessage());
                ProcessLog.warn(ProcessLog.JAVA, "dispatch.channel-failed", c.name() + " " + e.getClass().getSimpleName());
            }
        }
        int tries = m.getAttempts() + 1;
        m.setAttempts(tries); m.setLastError(last);
        Optional<java.time.Duration> wait = DispatchRules.waitAfter(tries);
        if (wait.isPresent()) { m.setStatus(DispatchRules.RETRY); m.setNextAttemptAt(now().plus(wait.get())); }
        else { m.setStatus(DispatchRules.FAILED); ProcessLog.warn(ProcessLog.JAVA, "dispatch.failed", "gave up on " + m.getKind() + " -> " + m.getTarget()); }
        repo.save(m);
    }

    // ---- admin side ------------------------------------------------------------------------------------------------------------------
    public Map<String, Object> status() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("enabled", enabled);
        m.put("counts", Map.of("queued", repo.countByStatus("QUEUED"), "retry", repo.countByStatus("RETRY"), "sent", repo.countByStatus("SENT"), "failed", repo.countByStatus("FAILED")));
        m.put("order", order);
        m.put("ready", channels.stream().filter(DispatchChannel::ready).map(DispatchChannel::name).toList());
        m.put("disabled", new TreeSet<>(disabled));
        m.put("recent", repo.findTop30ByStatusInOrderByCreatedAtDesc(List.of("RETRY", "FAILED")).stream()
                .map(x -> Map.<String, Object>of("id", x.getId(), "to", x.getTarget(), "kind", String.valueOf(x.getKind()), "status", x.getStatus(), "tries", x.getAttempts(), "error", String.valueOf(x.getLastError()))).toList());
        m.put("advice", advice());
        return m;
    }

    /** What the advisor suggests. Rules today; the hotel admin approves each one (apply). */
    public List<Map<String, String>> advice() {
        List<Map<String, String>> a = new ArrayList<>();
        failStreak.forEach((ch, n) -> { if (DispatchRules.channelLooksDown(n) && !disabled.contains(ch))
            a.add(Map.of("action", "demote:" + ch, "text", ch + " failed " + n + " times in a row - move it to the end of the order so the next channel goes first.")); });
        long failed = repo.countByStatus("FAILED");
        if (failed > 0) a.add(Map.of("action", "resend-failed", "text", failed + " message(s) could not be delivered - resend them now."));
        if (usable(DispatchRules.PHONE).isEmpty()) a.add(Map.of("action", "info", "text", "No SMS / WhatsApp channel is configured - messages are only written to the log. Set a provider key (see README V4.1)."));
        return a;
    }

    /** The admin approved something. Returns a short sentence for the screen. */
    public String apply(String action) {
        String act = action == null ? "" : action.trim();
        if (act.startsWith("demote:")) {
            String ch = act.substring(7);
            List<String> o = new ArrayList<>(order); if (o.remove(ch)) o.add(ch); order = List.copyOf(o); failStreak.put(ch, 0);
            ProcessLog.info(ProcessLog.JAVA, "dispatch.advice", "admin approved: " + act); return ch + " moved to the end";
        }
        if (act.startsWith("disable:")) { disabled.add(act.substring(8)); ProcessLog.info(ProcessLog.JAVA, "dispatch.advice", "admin approved: " + act); return act.substring(8) + " switched off"; }
        if (act.startsWith("enable:")) { disabled.remove(act.substring(7)); return act.substring(7) + " switched on"; }
        if (act.equals("resend-failed")) {
            List<OutboxMessage> f = repo.findByStatus("FAILED");
            f.forEach(x -> { x.setStatus(DispatchRules.RETRY); x.setAttempts(0); x.setNextAttemptAt(now()); repo.save(x); });
            ProcessLog.info(ProcessLog.JAVA, "dispatch.advice", "admin approved: resend " + f.size()); return f.size() + " message(s) queued again";
        }
        if (act.startsWith("resend:")) {
            return repo.findById(act.substring(7)).map(x -> { x.setStatus(DispatchRules.RETRY); x.setAttempts(0); x.setNextAttemptAt(now()); repo.save(x); return "queued again"; }).orElse("not found");
        }
        return "nothing to do";
    }
}
