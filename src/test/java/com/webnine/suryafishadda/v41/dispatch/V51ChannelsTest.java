package com.webnine.suryafishadda.v41.dispatch;

import org.junit.jupiter.api.Test;
import java.nio.file.Files;
import java.time.LocalDate;
import static org.junit.jupiter.api.Assertions.*;

class V51ChannelsTest {
    @Test void twilioStopsAfterItsLastDay() {
        assertTrue(DispatchRules.activeUntil("", LocalDate.of(2030, 1, 1)));
        assertTrue(DispatchRules.activeUntil("2027-01-27", LocalDate.of(2027, 1, 27)));
        assertFalse(DispatchRules.activeUntil("2027-01-27", LocalDate.of(2027, 1, 28)));
        assertTrue(DispatchRules.activeUntil("not a date", LocalDate.of(2030, 1, 1)));
    }
    @Test void whatsappTemplateRequest() {
        HttpSpec w = ProviderChannels.whatsappTemplate("PID", "TOK", "919986100110", "welcome_msg", "en", "Hello\nthere");
        assertTrue(w.url().endsWith("/PID/messages"));
        assertTrue(w.body().contains("\"type\":\"template\"")); assertTrue(w.body().contains("welcome_msg")); assertFalse(w.body().contains("\\n"));
    }
    @Test void defaultOrderPutsTwilioLast() {
        var o = DispatchRules.order("android,whatsapp,msg91,fast2sms,shell,email,twilio");
        assertEquals("twilio", o.get(o.size() - 1)); assertEquals("android", o.get(0));
    }
    @Test void shellChannelNeedsAnExistingScriptAndReportsFailure() throws Exception {
        var sh = new ProviderChannels.Shell(); sh.script = "";
        assertFalse(sh.ready());
        if (System.getProperty("os.name").toLowerCase().contains("win")) return;
        var f = Files.createTempFile("notify", ".sh"); Files.writeString(f, "[ \"$2\" = sms ] && [ -n \"$3\" ] && exit 0\nexit 3\n");
        sh.script = f.toString(); assertTrue(sh.ready());
        sh.send("+919999999999", null, "hello");
        Files.writeString(f, "exit 3\n"); assertThrows(java.io.IOException.class, () -> sh.send("+919999999999", null, "hello"));
        Files.delete(f);
    }
}
