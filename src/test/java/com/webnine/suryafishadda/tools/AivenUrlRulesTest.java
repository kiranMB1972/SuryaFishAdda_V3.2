package com.webnine.suryafishadda.tools;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class AivenUrlRulesTest {
    private static final String HOST = "mysql-3e474346-suryahomestay1234.e.aivencloud.com";

    @Test void fullUrlIsKept() {
        String u = "jdbc:mysql://" + HOST + ":12345/suryafishadda?sslMode=REQUIRED";
        var r = AivenUrlRules.normalize(u, null, null);
        assertTrue(r.ok()); assertEquals(u, r.url()); assertNull(r.problem());
    }
    @Test void ownersPcCase_hostNameOnlyAndNoPort_isExplainedNotACrash() {
        var r = AivenUrlRules.normalize(HOST, null, null);
        assertFalse(r.ok());
        assertTrue(r.problem().contains("PORT is missing"));
        assertTrue(r.problem().contains(HOST));
        assertTrue(r.portMissing());                       // V7.2: the batch files ask for the port
        assertFalse(AivenUrlRules.normalize("https://x.com", null, null).portMissing());
    }
    @Test void hostNameOnlyWithPortVariableIsCompleted() {
        var r = AivenUrlRules.normalize(HOST, "12345", null);
        assertTrue(r.ok());
        assertEquals("jdbc:mysql://" + HOST + ":12345/suryafishadda?sslMode=REQUIRED&createDatabaseIfNotExist=true", r.url());
        assertNotNull(r.note());
    }
    @Test void hostAndPortAndDatabaseWritten() {
        assertEquals("jdbc:mysql://" + HOST + ":2222/other?sslMode=REQUIRED&createDatabaseIfNotExist=true", AivenUrlRules.normalize(HOST + ":2222/other", null, null).url());
        assertTrue(AivenUrlRules.normalize(HOST + ":2222", null, "mydb").url().contains("/mydb?"));
    }
    @Test void mysqlSchemeWithoutJdbcAndQuotes() {
        assertEquals("jdbc:mysql://h.example.com:1/d", AivenUrlRules.normalize("\"mysql://h.example.com:1/d\"  ", null, null).url());
    }
    @Test void nonsenseGetsAPlainProblem() {
        assertFalse(AivenUrlRules.normalize("", null, null).ok());
        assertFalse(AivenUrlRules.normalize("https://example.com", null, null).ok());
        assertFalse(AivenUrlRules.normalize("localhost", "3306", null).ok());                 // no dot = not an Aiven host
        assertFalse(AivenUrlRules.normalize("jdbc:postgresql://x:1/y", null, null).ok());
    }
    @Test void partsAreReadWithDefaultPort() {
        assertArrayEquals(new String[]{"h.x.com", "3306", "db"}, AivenUrlRules.parts("jdbc:mysql://h.x.com/db?a=b"));
        assertArrayEquals(new String[]{"h.x.com", "99", ""}, AivenUrlRules.parts("jdbc:mysql://h.x.com:99"));
        assertNull(AivenUrlRules.parts("nonsense"));
    }
    @Test void longValuesAreNeverPrintedWhole() { assertTrue(AivenUrlRules.head("x".repeat(80)).length() < 30); }
}
