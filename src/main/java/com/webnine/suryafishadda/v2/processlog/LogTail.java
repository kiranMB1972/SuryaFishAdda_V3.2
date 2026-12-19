package com.webnine.suryafishadda.v2.processlog;

import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/** Reads only the NEW lines of a growing text file (Kong's docker log), remembering where it stopped. Plain Java. */
public final class LogTail {
    private final Path file;
    private long offset = -1;                       // -1 = first look: start at the END (old history is not replayed into the log)

    public LogTail(Path file) { this.file = file; }

    public synchronized List<String> poll() {
        List<String> out = new ArrayList<>();
        try {
            if (!Files.isRegularFile(file)) { offset = -1; return out; }
            long size = Files.size(file);
            if (offset < 0 || size < offset) { offset = size < offset ? 0 : size; if (offset == size) return out; }      // first look, or the file was restarted
            if (size == offset) return out;
            try (RandomAccessFile f = new RandomAccessFile(file.toFile(), "r")) {
                f.seek(offset);
                byte[] buf = new byte[(int) Math.min(size - offset, 256 * 1024)];
                int n = f.read(buf);
                if (n <= 0) return out;
                int end = n;
                while (end > 0 && buf[end - 1] != '\n') end--;           // a half-written last line waits for the next look
                if (end == 0) return out;
                offset += end;
                for (String l : new String(buf, 0, end, StandardCharsets.UTF_8).split("\\r?\\n")) if (!l.isBlank()) out.add(l);
            }
        } catch (IOException | RuntimeException e) { /* the next look tries again */ }
        return out;
    }
}
