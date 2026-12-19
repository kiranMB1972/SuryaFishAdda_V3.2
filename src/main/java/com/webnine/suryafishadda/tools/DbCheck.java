package com.webnine.suryafishadda.tools;

import java.io.IOException;
import java.io.InputStream;
import java.io.Reader;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.*;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Properties;

/**
 * V1.2 - Aiven cloud database status check, run by Build_all.bat, Run_All.bat and the client's Start file.
 * Plain Java (no Spring), so it answers in a few seconds:
 *   1. finds the settings: Windows environment variable first, else %USERPROFILE%\SuryaFishAdda\secrets.properties;
 *   2. host name -> address (internet / DNS), 3. TCP port open (service powered on / firewall),
 *   4. real login + SELECT 1 + server version, 5. Surya Fish Adda tables and today's bookings.
 * Exit code: 0 = UP, 1 = DOWN, 2 = not configured (the app then runs OFFLINE on its local database).
 * Run:  java -cp SuryaFishAdda.jar -Dloader.main=com.webnine.suryafishadda.tools.DbCheck org.springframework.boot.loader.launch.PropertiesLauncher
 */
public final class DbCheck {

    public static void main(String[] args) {
        int code;
        try { code = run(); }
        catch (Throwable t) {                                    // V7.1: Build_all must never show a Java stack trace to the person running it
            code = down("The status check itself could not finish (" + shortMsg(String.valueOf(t)) + ")",
                    "Run Build_all.bat again; if it repeats, send the line above to the developer.");
        }
        System.exit(code);
    }

    static int run() {
        Properties secrets = loadSecrets();
        String url = pick("AIVEN_JDBC_URL", secrets);
        String user = pick("AIVEN_USER", secrets);
        String pass = pick("AIVEN_PASSWORD", secrets);
        line("==============================================================");
        line(" Surya Fish Adda - cloud database (Aiven MySQL) status");
        line("==============================================================");
        if (blank(url)) {
            line(" DB STATUS : NOT CONFIGURED");
            line(" The app will run OFFLINE on its local database (data folder).");
            line(" To use Aiven: put AIVEN_JDBC_URL, AIVEN_USER, AIVEN_PASSWORD in");
            line("   " + secretsPath());
            return 2;
        }
        // V7.1: understand every usual way the address is written; a wrong one gets a plain explanation (owner's PC held only the host name)
        AivenUrlRules.Result fixed = AivenUrlRules.normalize(url, pick("AIVEN_PORT", secrets), pick("AIVEN_DB", secrets));
        line(" Setting   : AIVEN_JDBC_URL read from " + (blank(System.getenv("AIVEN_JDBC_URL")) ? "secrets.properties" : "the Windows environment variable"));
        if (fixed.portMissing()) {                       // V7.2: not a failure - the batch file asks for the port once and remembers it
            line(" DB STATUS : NOT READY - " + fixed.problem());
            line(" Next      : type the port from console.aiven.io > your MySQL service > Overview (Connection information).");
            return 4;
        }
        if (!fixed.ok())
            return down(fixed.problem(),
                    "Open console.aiven.io > your MySQL service > Overview > Connection information: copy the Host and the Port. Then set the Windows variable "
                    + "AIVEN_JDBC_URL to   jdbc:mysql://HOST:PORT/suryafishadda?sslMode=REQUIRED   (Win+R > sysdm.cpl > Advanced > Environment Variables) - "
                    + "or keep only the host name there and add a second variable AIVEN_PORT = the port. Close this window and run Build_all.bat again.");
        if (fixed.note() != null) line(" Note      : " + fixed.note());
        url = fixed.url();
        String[] parts = AivenUrlRules.parts(url);
        String host = parts[0], db = parts[2];
        int port = Integer.parseInt(parts[1]);
        line(" Host      : " + host + ":" + port + "   database: " + (db.isEmpty() ? "(default)" : db));

        try {                                                          // 2. DNS
            InetAddress.getByName(host);
        } catch (UnknownHostException e) {
            return down("Cannot find the Aiven host name", "Check the internet connection of this PC (or the host name in the URL).");
        }
        long t0 = System.nanoTime();
        try (Socket s = new Socket()) {                                // 3. TCP
            s.connect(new InetSocketAddress(host, port), 8000);
        } catch (IOException e) {
            return down("The Aiven server does not answer on port " + port,
                    "The Aiven service may be POWERED OFF (free plans switch off when idle) - open console.aiven.io and power it on; "
                    + "or a firewall / weak internet is blocking it.");
        }
        long tcpMs = (System.nanoTime() - t0) / 1_000_000;

        String full = url + (url.contains("?") ? "&" : "?") + "connectTimeout=10000&socketTimeout=15000";
        DriverManager.setLoginTimeout(15);
        long t1 = System.nanoTime();
        try (Connection c = DriverManager.getConnection(full, user, pass)) {   // 4. login
            long loginMs = (System.nanoTime() - t1) / 1_000_000;
            String version;
            try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT VERSION()")) {
                rs.next();
                version = rs.getString(1);
            }
            line(" DB STATUS : UP   (MySQL " + version + ", network " + tcpMs + " ms, login " + loginMs + " ms)");
            if (loginMs > 4000) line(" NOTE      : the connection is SLOW - customers may wait; check the internet speed.");
            tables(c);
            line("==============================================================");
            return 0;
        } catch (SQLException e) {
            String m = String.valueOf(e.getMessage());
            String state = String.valueOf(e.getSQLState());
            if (state.startsWith("28") || m.contains("Access denied"))
                return down("Wrong Aiven user name or password", "Check AIVEN_USER / AIVEN_PASSWORD (a changed password must be updated in the secrets file).");
            if (m.toLowerCase().contains("ssl"))
                return down("Secure (SSL) connection failed", "Keep sslMode=REQUIRED in AIVEN_JDBC_URL; check the PC's date and time.");
            if (state.startsWith("08"))
                return down("Connection to Aiven broke off", "The service may be starting or overloaded - try again in a minute. (" + shortMsg(m) + ")");
            return down("Database error: " + shortMsg(m), "See the Aiven console for the service state.");
        }
    }

    /** 5. which Surya Fish Adda tables exist yet, and today's bookings (if the app has run on this database). */
    private static void tables(Connection c) {
        String[] names = {"booking", "booking_item", "menu_item", "daily_counter", "pending_order", "app_user", "expense", "welcome_line"};
        int found = 0;
        for (String n : names) {
            try (ResultSet rs = c.getMetaData().getTables(c.getCatalog(), null, n, new String[]{"TABLE"})) { if (rs.next()) found++; }
            catch (SQLException ignored) { /* counted as missing */ }
        }
        if (found == 0) { line(" Tables    : none yet - the app creates them on its first start."); return; }
        line(" Tables    : " + found + " of " + names.length + " present" + (found < names.length ? " (the rest are created at the next start)" : ""));
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM booking WHERE business_date = ?")) {
            ps.setDate(1, Date.valueOf(LocalDate.now(ZoneId.of("Asia/Kolkata"))));
            try (ResultSet rs = ps.executeQuery()) { if (rs.next()) line(" Today     : " + rs.getInt(1) + " booking(s) so far"); }
        } catch (SQLException ignored) { /* table not there yet */ }
    }

    private static int down(String what, String fix) {
        line(" DB STATUS : DOWN");
        line(" Problem   : " + what);
        line(" What to do: " + fix);
        line(" Until it is UP, online customers cannot order.");
        line("==============================================================");
        return 1;
    }

    static Path secretsPath() { return Paths.get(System.getProperty("user.home"), "SuryaFishAdda", "secrets.properties"); }

    static Properties loadSecrets() {
        Properties p = new Properties();
        Path f = secretsPath();
        if (Files.exists(f)) {
            try (InputStream in = Files.newInputStream(f); Reader r = new java.io.InputStreamReader(in, StandardCharsets.UTF_8)) { p.load(r); }
            catch (IOException e) { line(" (could not read " + f + ": " + e.getMessage() + ")"); }
        }
        return p;
    }

    static String pick(String key, Properties secrets) {
        String env = System.getenv(key);
        return !blank(env) ? env.trim() : (secrets.getProperty(key) == null ? null : secrets.getProperty(key).trim());
    }

    private static String shortMsg(String m) { String s = m.replaceAll("\\s+", " "); return s.length() > 140 ? s.substring(0, 140) + "..." : s; }
    private static boolean blank(String s) { return s == null || s.isBlank(); }
    private static void line(String s) { System.out.println(s); }

    private DbCheck() {}
}
