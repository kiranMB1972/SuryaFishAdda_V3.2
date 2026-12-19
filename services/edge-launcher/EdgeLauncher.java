import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Surya Fish Adda - Edge launcher (a tiny standalone Java service: no port, no libraries, nothing to install).
 *
 *   java services\edge-launcher\EdgeLauncher.java http://localhost:8093/
 *
 * 1. closes the Microsoft Edge window this app opened before (only Edge processes that use the app's OWN profile folder -
 *    the customer's / developer's other Edge windows are never touched);
 * 2. opens ONE fresh Edge window with the app (one single tab).
 * Run_All.bat calls it, and so does the app itself when a link is Ctrl+clicked in the command window and the PC's default browser is Chrome.
 * Windows only (the hotel PC); on other systems it just prints the address.
 */
public final class EdgeLauncher {
    static final String PROFILE_NAME = "SuryaFishAdda\\edge";

    /** The Edge command line. Pure function - the unit test checks it. */
    static List<String> edgeCommand(String edgeExe, String profileDir, String url) {
        List<String> c = new ArrayList<>();
        c.add(edgeExe);
        c.add("--user-data-dir=" + profileDir);
        c.add("--no-first-run");
        c.add("--no-default-browser-check");
        c.add("--new-window");
        // V2.4: NO "--use-fake-ui-for-media-stream" any more - Edge showed the yellow bar "You're using an unsupported command-line flag ...
        // This poses stability and security risks." under the address box. The microphone is still allowed without a question, the supported way:
        // the Edge policy AudioCaptureAllowedUrls (scripts/Edge_Mic_Allow.ps1, run by Run_All.bat) + the profile's own site permission (seedMic below).
        c.add(url);
        return c;
    }

    /** V2.4: the profile's "Preferences" JSON that allows the microphone for the app's address (and nothing else). Pure - tested.
     *  V6.0: the same file also allows LOCATION for the app's address, so "localhost:8093 wants to know your location" is never asked
     *  in the app's own Edge window (phones and other browsers still ask once - no website can skip that). */
    static String micPreferences(String origin) {
        String o = origin.replaceAll("/+$", "");
        String allow = "{\"" + o + ",*\":{\"setting\":1}}";
        return "{\"profile\":{\"content_settings\":{\"exceptions\":{\"media_stream_mic\":" + allow + ",\"geolocation\":" + allow + "}}}}";
    }

    /** V6.0: does an existing Preferences file already allow location for this address? Pure - tested. */
    static boolean hasLocation(String prefsJson, String origin) {
        String o = origin.replaceAll("/+$", "");
        return prefsJson != null && prefsJson.contains("\"geolocation\"") && prefsJson.contains("\"" + o + ",*\"");
    }

    /** Writes that Preferences file ONLY when the app's own profile has none yet (first start). An existing profile is never edited. */
    static void seedMic(Path profile, String url) {
        try {
            Path prefs = profile.resolve("Default").resolve("Preferences");
            String origin = url.replaceFirst("^(https?://[^/]+).*$", "$1");
            if (Files.exists(prefs)) {
                // V6.0: a profile made by V5.x has the microphone but not location. ONLY this app's own profile (never your normal Edge) is
                // given the V6 permissions once; the old file is kept as Preferences.v5.bak. Edge is closed at this moment (Run_All closed it).
                String old = Files.readString(prefs);
                if (hasLocation(old, origin)) return;
                Path bak = prefs.resolveSibling("Preferences.v5.bak");
                if (!Files.exists(bak)) Files.writeString(bak, old);
                Files.writeString(prefs, micPreferences(origin));
                return;
            }
            Files.createDirectories(prefs.getParent());
            Files.writeString(prefs, micPreferences(origin));
        } catch (Exception e) { /* never stops the window from opening - the Edge policy still allows the microphone */ }
    }

    static String findEdge() {
        String[] roots = {System.getenv("ProgramFiles(x86)"), System.getenv("ProgramFiles"), System.getenv("LOCALAPPDATA")};
        for (String r : roots) {
            if (r == null) continue;
            File f = new File(r, "Microsoft\\Edge\\Application\\msedge.exe");
            if (f.isFile()) return f.getAbsolutePath();
        }
        return "msedge";                                                  // on the PATH / App Paths
    }

    /** V4.0: the files Edge restores old tabs from. The force-kill leaves them behind, so every run re-opened the old tabs PLUS a new one (5 tabs). Pure - tested. */
    static List<String> sessionFiles() {
        return List.of("Default/Sessions", "Default/Current Session", "Default/Current Tabs", "Default/Last Session", "Default/Last Tabs");
    }

    /** V4.0: deletes the session-restore files of the app's OWN profile (never the user's normal Edge profile). */
    static void clearSessions(Path profile) {
        for (String rel : sessionFiles()) {
            try {
                Path f = profile.resolve(rel);
                if (Files.isDirectory(f)) { try (var w = Files.walk(f)) { w.sorted(java.util.Comparator.reverseOrder()).forEach(x -> x.toFile().delete()); } }
                else Files.deleteIfExists(f);
            } catch (Exception e) { /* a locked file is not worth stopping for */ }
        }
    }

    /** java EdgeLauncher.java --selftest : checks the command line it would run (no Edge is started). Returns the number of problems. */
    static int selfTest() {
        int bad = 0;
        List<String> c = edgeCommand("C:\\Edge\\msedge.exe", "C:\\P\\edge", "http://localhost:8093/#/admin");
        if (!c.get(0).endsWith("msedge.exe")) { System.out.println("FAIL exe"); bad++; }
        if (!c.contains("--user-data-dir=C:\\P\\edge")) { System.out.println("FAIL profile"); bad++; }
        if (c.stream().anyMatch(a -> a.startsWith("--use-fake") || a.startsWith("--disable-web-security") || a.startsWith("--no-sandbox"))) { System.out.println("FAIL unsupported flag (Edge warns about it)"); bad++; }   // V2.4
        if (!sessionFiles().contains("Default/Current Session") || sessionFiles().stream().anyMatch(f -> f.contains("Preferences"))) { System.out.println("FAIL session files"); bad++; }   // V4.0
        String seeded = micPreferences("http://localhost:8093");
        if (!seeded.contains("\"media_stream_mic\"") || !seeded.contains("http://localhost:8093,*")) { System.out.println("FAIL mic permission"); bad++; }
        if (!seeded.contains("\"geolocation\"") || !hasLocation(seeded, "http://localhost:8093/")) { System.out.println("FAIL location permission"); bad++; }
        if (hasLocation("{\"profile\":{\"content_settings\":{\"exceptions\":{\"media_stream_mic\":{\"http://localhost:8093,*\":{\"setting\":1}}}}}}", "http://localhost:8093")) { System.out.println("FAIL V5 profile seen as having location"); bad++; }
        if (!c.contains("--new-window")) { System.out.println("FAIL new-window"); bad++; }
        if (!"http://localhost:8093/#/admin".equals(c.get(c.size() - 1))) { System.out.println("FAIL url last"); bad++; }
        System.out.println(bad == 0 ? "EdgeLauncher self-test: all passed" : "EdgeLauncher self-test: " + bad + " problem(s)");
        return bad;
    }

    public static void main(String[] args) throws Exception {
        if (args.length > 0 && args[0].equals("--selftest")) { System.exit(selfTest() == 0 ? 0 : 1); }
        String url = args.length > 0 ? args[0] : "http://localhost:8093/";
        if (!url.startsWith("http://localhost:") && !url.startsWith("http://127.0.0.1:")) { System.err.println("Only localhost addresses are opened."); System.exit(2); }
        boolean windows = System.getProperty("os.name", "").toLowerCase().contains("win");
        if (!windows) { System.out.println("Open " + url + " in Microsoft Edge."); return; }

        // V2.3: Run_All.bat closes the old window EARLY ("--close", while the app is still starting) and opens the new one when the app answers ("--open").
        // Without a flag it does both, as before (the app itself uses that when a link is Ctrl+clicked).
        boolean closeOnly = args.length > 1 && args[1].equals("--close"), openOnly = args.length > 1 && args[1].equals("--open");
        String local = System.getenv("LOCALAPPDATA");
        Path profile = Path.of(local != null ? local : System.getProperty("user.home"), PROFILE_NAME);
        Files.createDirectories(profile);

        if (!openOnly) {
            // 1. close the previous app window (only processes that carry our profile folder in their command line)
            String ps = "Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | Where-Object { $_.CommandLine -like '*" + PROFILE_NAME + "*' }"
                    + " | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }";
            Process kill = new ProcessBuilder("powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps).redirectErrorStream(true).start();
            kill.getInputStream().readAllBytes();
            kill.waitFor();
            Thread.sleep(openOnly ? 0 : 400);
            clearSessions(profile);   // V4.0: no restored old tabs -> ONE tab only
        }
        if (closeOnly) return;

        // 2. open one fresh window (V2.4: on the very first start the app's own profile gets the microphone permission for this address)
        seedMic(profile, url);
        new ProcessBuilder(edgeCommand(findEdge(), profile.toString(), url)).start();
        System.out.println("Opened Surya Fish Adda in Microsoft Edge.");
    }
}
