package com.webnine.suryafishadda.v41.dispatch;

import com.webnine.suryafishadda.gateway.SmsGateway;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * V4.1 the channels. Each is switched on only when its key is set (environment variable or secrets.properties) - nothing is hard-coded.
 * The request builders are static and pure, so JUnit checks them without any network or account.
 */
public class ProviderChannels {
    private ProviderChannels() { }

    // ---- request builders (pure) --------------------------------------------------------------------------------------------------
    static HttpSpec fast2sms(String key, String route, String sender, String templateId, String to10, String text) {
        Map<String, String> f = new java.util.LinkedHashMap<>();
        f.put("route", route); f.put("numbers", to10); f.put("message", text);
        if (!sender.isBlank()) f.put("sender_id", sender);
        if (!templateId.isBlank()) f.put("template_id", templateId);
        return new HttpSpec("https://www.fast2sms.com/dev/bulkV2", HttpSpec.headers("authorization", key, "Content-Type", "application/x-www-form-urlencoded"), HttpSpec.form(f));
    }
    static HttpSpec msg91(String authKey, String templateId, String var, String to91, String text) {
        String body = HttpSpec.json(Map.of("template_id", templateId, "recipients", List.of(Map.of("mobiles", to91, var, text))));
        return new HttpSpec("https://control.msg91.com/api/v5/flow/", HttpSpec.headers("authkey", authKey, "Content-Type", "application/json"), body);
    }
    static HttpSpec androidGateway(String baseUrl, String authHeader, String to, String text) {
        String url = baseUrl.replaceAll("/+$", "") + "/message";
        return new HttpSpec(url, authHeader.isBlank() ? HttpSpec.headers("Content-Type", "application/json") : HttpSpec.headers("Content-Type", "application/json", "Authorization", authHeader),
                HttpSpec.json(Map.of("phoneNumbers", List.of(to), "message", text)));
    }
    /** Business-started WhatsApp messages (a welcome, an order update) must use an approved TEMPLATE with one {{1}} variable; free text only works inside 24 h of the customer's own message. */
    static HttpSpec whatsappTemplate(String phoneId, String token, String to91, String template, String lang, String text) {
        Map<String, Object> tpl = Map.of("name", template, "language", Map.of("code", lang),
                "components", List.of(Map.of("type", "body", "parameters", List.of(Map.of("type", "text", "text", text.replace('\n', ' '))))));
        return new HttpSpec("https://graph.facebook.com/v20.0/" + phoneId + "/messages", HttpSpec.headers("Authorization", "Bearer " + token, "Content-Type", "application/json"),
                HttpSpec.json(Map.of("messaging_product", "whatsapp", "to", to91, "type", "template", "template", tpl)));
    }
    static HttpSpec whatsapp(String phoneId, String token, String to91, String text) {
        return new HttpSpec("https://graph.facebook.com/v20.0/" + phoneId + "/messages", HttpSpec.headers("Authorization", "Bearer " + token, "Content-Type", "application/json"),
                HttpSpec.json(Map.of("messaging_product", "whatsapp", "to", to91, "type", "text", "text", Map.of("body", text))));
    }

    // ---- channels -------------------------------------------------------------------------------------------------------------------
    /** The existing Twilio gateway (V1.2), reused as it is. */
    @Component
    public static class Twilio implements DispatchChannel {
        private final List<SmsGateway> gateways;
        @Value("${fishadda.sms.twilio-until:}") String until;          // V5.1: the trial lasts about 45 days - after this date (yyyy-MM-dd) Twilio is skipped
        public Twilio(List<SmsGateway> gateways) { this.gateways = gateways; }
        private SmsGateway g() { return gateways.stream().filter(x -> "twilio".equalsIgnoreCase(x.name())).findFirst().orElse(null); }
        public String name() { return "twilio"; }
        public String group() { return DispatchRules.PHONE; }
        public boolean ready() { SmsGateway g = g(); return g != null && g.ready() && DispatchRules.activeUntil(until, java.time.LocalDate.now()); }
        public void send(String to, String subject, String body) throws Exception { g().send(to, body); }
    }

    @Component
    public static class Fast2Sms implements DispatchChannel {
        @Value("${fishadda.dispatch.fast2sms.key:}") String key;
        @Value("${fishadda.dispatch.fast2sms.route:dlt}") String route;
        @Value("${fishadda.dispatch.fast2sms.sender:}") String sender;
        @Value("${fishadda.dispatch.fast2sms.template:}") String template;
        public String name() { return "fast2sms"; }
        public String group() { return DispatchRules.PHONE; }
        public boolean ready() { return !key.isBlank(); }
        public void send(String to, String subject, String body) throws Exception {
            String ten = DispatchRules.indianTen(to).orElseThrow(() -> new IllegalArgumentException("not an Indian mobile"));
            fast2sms(key, route, sender, template, ten, body).post();
        }
    }

    @Component
    public static class Msg91 implements DispatchChannel {
        @Value("${fishadda.dispatch.msg91.key:}") String key;
        @Value("${fishadda.dispatch.msg91.template:}") String template;
        @Value("${fishadda.dispatch.msg91.var:message}") String var;
        public String name() { return "msg91"; }
        public String group() { return DispatchRules.PHONE; }
        public boolean ready() { return !key.isBlank() && !template.isBlank(); }
        public void send(String to, String subject, String body) throws Exception { msg91(key, template, var, DispatchRules.international(to), body).post(); }
    }

    /** The hotel's own Android phone running an "SMS gateway" app on the same Wi-Fi / internet address; uses the hotel SIM. */
    @Component
    public static class AndroidPhone implements DispatchChannel {
        @Value("${fishadda.dispatch.android.url:}") String url;
        @Value("${fishadda.dispatch.android.auth:}") String auth;
        public String name() { return "android"; }
        public String group() { return DispatchRules.PHONE; }
        public boolean ready() { return !url.isBlank(); }
        public void send(String to, String subject, String body) throws Exception { androidGateway(url, auth, to.startsWith("+") ? to : "+" + DispatchRules.international(to), body).post(); }
    }

    @Component
    public static class WhatsApp implements DispatchChannel {
        @Value("${fishadda.dispatch.whatsapp.phone-id:}") String phoneId;
        @Value("${fishadda.dispatch.whatsapp.token:}") String token;
        @Value("${fishadda.dispatch.whatsapp.template:}") String template;
        @Value("${fishadda.dispatch.whatsapp.lang:en}") String lang;
        public String name() { return "whatsapp"; }
        public String group() { return DispatchRules.PHONE; }
        public boolean ready() { return !phoneId.isBlank() && !token.isBlank(); }
        public void send(String to, String subject, String body) throws Exception {
            (template.isBlank() ? whatsapp(phoneId, token, DispatchRules.international(to), body) : whatsappTemplate(phoneId, token, DispatchRules.international(to), template, lang, body)).post();
        }
    }

    /** Gmail (or any SMTP): spring.mail.* + an App Password. Only ready when a user name is set. */
    @Component
    public static class Email implements DispatchChannel {
        private final ObjectProvider<JavaMailSender> sender;
        @Value("${spring.mail.username:}") String user;
        @Value("${fishadda.dispatch.mail.from:}") String from;
        public Email(ObjectProvider<JavaMailSender> sender) { this.sender = sender; }
        public String name() { return "email"; }
        public String group() { return DispatchRules.EMAIL; }
        public boolean ready() { return !user.isBlank() && sender.getIfAvailable() != null; }
        public void send(String to, String subject, String body) {
            SimpleMailMessage m = new SimpleMailMessage();
            m.setFrom(from.isBlank() ? user : from); m.setTo(to); m.setSubject(subject == null || subject.isBlank() ? "Surya Fish Adda" : subject); m.setText(body);
            sender.getObject().send(m);
        }
    }

    /**
     * V5.1 "Unix-shell" channel: runs one small script that YOU own (scripts/notify.sh or scripts/notify.cmd) with three arguments: phone, "sms", text.
     * The script may do anything light (curl to a gateway, mailx, a WhatsApp CLI). Ready only when FISHADDA_NOTIFY_SCRIPT points to an existing file.
     * Exit code 0 = accepted; anything else = failed, so the next channel is tried.
     */
    @Component
    public static class Shell implements DispatchChannel {
        @Value("${fishadda.dispatch.shell.script:}") String script;
        public String name() { return "shell"; }
        public String group() { return DispatchRules.PHONE; }
        public boolean ready() { return !script.isBlank() && new java.io.File(script).isFile(); }
        public void send(String to, String subject, String body) throws Exception {
            boolean win = System.getProperty("os.name", "").toLowerCase().contains("win");
            List<String> cmd = win ? List.of("cmd", "/c", script, to, "sms", body) : List.of("sh", script, to, "sms", body);
            Process p = new ProcessBuilder(cmd).redirectErrorStream(true).start();
            if (!p.waitFor(20, java.util.concurrent.TimeUnit.SECONDS)) { p.destroyForcibly(); throw new java.io.IOException("notify script took more than 20 s"); }
            if (p.exitValue() != 0) throw new java.io.IOException("notify script exit code " + p.exitValue());
        }
    }
}
