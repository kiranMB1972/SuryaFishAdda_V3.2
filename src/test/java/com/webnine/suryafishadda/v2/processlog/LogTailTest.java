package com.webnine.suryafishadda.v2.processlog;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;

import static org.junit.jupiter.api.Assertions.*;

/** The Kong log reader: only new lines, never a half line, survives a restarted file. */
class LogTailTest {
    private static void add(Path f, String s) throws Exception { Files.writeString(f, s, StandardOpenOption.CREATE, StandardOpenOption.APPEND); }

    @Test void startsAtTheEndAndThenReadsOnlyNewLines() throws Exception {
        Path f = Files.createTempFile("kong", ".log");
        add(f, "old line\n");
        LogTail t = new LogTail(f);
        assertTrue(t.poll().isEmpty());                       // history is not replayed
        add(f, "new 1\nnew 2\n");
        assertEquals(java.util.List.of("new 1", "new 2"), t.poll());
        assertTrue(t.poll().isEmpty());
    }

    @Test void aHalfWrittenLineWaits() throws Exception {
        Path f = Files.createTempFile("kong2", ".log");
        LogTail t = new LogTail(f);
        t.poll();
        add(f, "complete\npart");
        assertEquals(java.util.List.of("complete"), t.poll());
        add(f, "ial\n");
        assertEquals(java.util.List.of("partial"), t.poll());
    }

    @Test void aRestartedFileIsReadFromItsStart() throws Exception {
        Path f = Files.createTempFile("kong3", ".log");
        add(f, "a long first life of the file\n");
        LogTail t = new LogTail(f);
        t.poll();
        Files.writeString(f, "fresh\n");                      // truncated and rewritten, shorter than before
        assertEquals(java.util.List.of("fresh"), t.poll());
    }

    @Test void aMissingFileIsQuiet() { assertTrue(new LogTail(Path.of("/no/such/kong.log")).poll().isEmpty()); }
}
