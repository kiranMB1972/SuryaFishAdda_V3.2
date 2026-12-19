package com.webnine.suryafishadda.v24.complaint;

import com.webnine.suryafishadda.service.ApiException;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import java.util.zip.GZIPInputStream;

/**
 * V2.4 complaint log - reads the app's own log files (read-only) and hands them to {@link ComplaintRules}.
 * Files: logs/suryafishadda.log (+ that day's rotated .gz files) and every *.log in the "Run Anomolies" folder.
 * Safety: only those folders, only *.log / *.gz names, at most 400,000 lines per file, under /api/admin (hotel admin only).
 */
@Service
public class ComplaintService {
    private static final int MAX_LINES = 400_000;
    private final Path logFile;
    private final Path anomalies;

    public ComplaintService(@Value("${logging.file.name:./logs/suryafishadda.log}") String logFile, @Value("${fishadda.runlog.folder:./Run Anomolies}") String anomalies) {
        this.logFile = Path.of(logFile); this.anomalies = Path.of(anomalies);
    }

    public ComplaintRules.Result analyse(String dayRaw, Integer token, String words, int window) {
        String day = ComplaintRules.isoDay(dayRaw);
        if (day == null) throw ApiException.bad("BAD_DAY", "Day as 10-Dec-2026 or 2026-12-10");
        if (token != null && (token < 1 || token > 100_000)) throw ApiException.bad("BAD_TOKEN", "Token number 1 or more");
        String w = words == null ? "" : words.strip();
        if (w.length() > 80) throw ApiException.bad("BAD_WORDS", "At most 80 characters");
        int win = Math.max(1, Math.min(120, window));
        long t0 = System.nanoTime();
        List<ComplaintRules.Result> parts = new ArrayList<>();
        files(day).forEach(f -> parts.add(ComplaintRules.analyse(f.getFileName().toString(), read(f), day, token, w, win)));
        ComplaintRules.Result r = ComplaintRules.merge(parts, parts.isEmpty() ? "No log files found yet (the app writes them in the logs and Run Anomolies folders)." : "");
        ProcessLog.info(ProcessLog.JAVA, "complaint.analyse", day + (token != null ? " token " + token : "") + (w.isEmpty() ? "" : " words") + ": "
                + r.order().size() + " order line(s), " + r.problems().size() + " problem(s)", (System.nanoTime() - t0) / 1_000_000);
        return r;
    }

    List<Path> files(String day) {
        List<Path> out = new ArrayList<>();
        if (Files.isRegularFile(logFile)) out.add(logFile);
        Path dir = logFile.toAbsolutePath().getParent();
        if (dir != null && Files.isDirectory(dir)) try (Stream<Path> s = Files.list(dir)) {
            s.filter(p -> ComplaintRules.rotatedOfDay(p.getFileName().toString(), day)).sorted().forEach(out::add);
        } catch (Exception e) { /* folder not readable: the main file is enough */ }
        if (Files.isDirectory(anomalies)) try (Stream<Path> s = Files.list(anomalies)) {
            s.filter(p -> p.getFileName().toString().endsWith(".log")).sorted().forEach(out::add);
        } catch (Exception e) { /* same */ }
        return out;
    }

    static List<String> read(Path f) {
        List<String> lines = new ArrayList<>();
        try (InputStream in0 = Files.newInputStream(f);
             InputStream in = f.getFileName().toString().endsWith(".gz") ? new GZIPInputStream(in0) : in0;
             BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String s;
            while ((s = r.readLine()) != null && lines.size() < MAX_LINES) lines.add(s);
        } catch (Exception e) {
            ProcessLog.warn(ProcessLog.JAVA, "complaint.read", f.getFileName() + " could not be read (" + e.getClass().getSimpleName() + ")");
        }
        return lines;
    }
}
