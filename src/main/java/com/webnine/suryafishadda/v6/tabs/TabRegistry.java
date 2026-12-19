package com.webnine.suryafishadda.v6.tabs;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * V6.0 microservice "one live tab on this PC, in ANY browser".
 * V4.0's one-tab only worked inside one browser (BroadcastChannel). Chrome and Edge, or two Edge profiles, could not see each other,
 * so old 8093 tabs stayed open after Run_All.bat opened a fresh window. Now every page on THIS PC (loopback address only) sends a tiny
 * heartbeat; the server answers who is the newest tab. Older tabs show "moved to the new window" and stop all their work.
 * Phones, tablets and Render visitors are never tracked (different address), so customers never push each other out.
 * Stop (StopApplication.bat / Run_All.bat) tells every tracked tab "stopped" first, so the count is known in ANY browser or profile.
 */
public final class TabRegistry {
    /** A tab: its own id, when its page was loaded (client clock, same PC), when the server last heard it, and its device words. */
    public record Tab(String id, long at, long seen, String device) {}

    public static final long ALIVE_MS = 10_000;          // a tab not heard for 10 s is gone (heartbeat every 3 s)
    public static final long STOP_MEMORY_MS = 120_000;   // after a stop, every tab that still beats is told "stopped" for 2 minutes

    private final Map<String, Tab> tabs = new ConcurrentHashMap<>();
    private volatile long stoppedAt = 0;

    /** One heartbeat. Returns {action: stay | yield | stopped, tabs: n}. */
    public Map<String, Object> beat(String id, long at, String device, long now) {
        Map<String, Object> out = new LinkedHashMap<>();
        if (id == null || id.isBlank()) { out.put("action", "stay"); out.put("tabs", 0); return out; }
        if (stoppedAt > 0 && now - stoppedAt < STOP_MEMORY_MS) { tabs.remove(id); out.put("action", "stopped"); out.put("tabs", live(now)); return out; }
        tabs.put(id, new Tab(id, at, now, device == null ? "" : device));
        prune(now);
        String newest = newest().map(Tab::id).orElse(id);
        out.put("action", newest.equals(id) ? "stay" : "yield");
        out.put("tabs", tabs.size());
        return out;
    }

    /** Stop: every tab still alive will hear "stopped" at its next heartbeat. Returns how many were alive (any browser). */
    public int stop(long now) { prune(now); stoppedAt = now; return tabs.size(); }

    /** A tab that closes itself (page hidden for good / unload). */
    public void bye(String id) { if (id != null) tabs.remove(id); }

    public int live(long now) { prune(now); return tabs.size(); }

    Optional<Tab> newest() {
        return tabs.values().stream().max(Comparator.comparingLong(Tab::at).thenComparing(Tab::id));
    }

    private void prune(long now) { tabs.values().removeIf(t -> now - t.seen() > ALIVE_MS); }

    /** Only the PC itself takes part: loopback address and no proxy header (Kong / Render forward other people's phones). */
    public static boolean tracked(String remoteAddr, String forwardedFor) {
        if (forwardedFor != null && !forwardedFor.isBlank()) return false;
        if (remoteAddr == null) return false;
        String a = remoteAddr.strip();
        return a.equals("127.0.0.1") || a.equals("::1") || a.equals("0:0:0:0:0:0:0:1") || a.startsWith("127.");
    }
}
