package com.webnine.suryafishadda.v41.dispatch;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** Request shapes only - no network, no account. */
class ProviderChannelsTest {
    @Test void fast2smsRequest() {
        HttpSpec s = ProviderChannels.fast2sms("KEY", "dlt", "SURYAF", "123", "9986100110", "hi there");
        assertEquals("https://www.fast2sms.com/dev/bulkV2", s.url());
        assertEquals("KEY", s.headers().get("authorization"));
        assertTrue(s.body().contains("numbers=9986100110") && s.body().contains("message=hi+there") && s.body().contains("template_id=123"));
    }
    @Test void msg91Request() {
        HttpSpec s = ProviderChannels.msg91("AK", "T1", "message", "919986100110", "paid");
        assertEquals("AK", s.headers().get("authkey"));
        assertTrue(s.body().contains("\"template_id\":\"T1\"") && s.body().contains("919986100110") && s.body().contains("\"message\":\"paid\""));
    }
    @Test void androidAndWhatsappRequests() {
        HttpSpec a = ProviderChannels.androidGateway("http://192.168.1.9:8080/", "Basic abc", "+919986100110", "x");
        assertEquals("http://192.168.1.9:8080/message", a.url()); assertEquals("Basic abc", a.headers().get("Authorization"));
        assertFalse(ProviderChannels.androidGateway("http://h", "", "+91", "x").headers().containsKey("Authorization"));
        HttpSpec w = ProviderChannels.whatsapp("PID", "TOK", "919986100110", "ok");
        assertTrue(w.url().endsWith("/PID/messages")); assertEquals("Bearer TOK", w.headers().get("Authorization")); assertTrue(w.body().contains("\"messaging_product\":\"whatsapp\""));
    }
}
