package com.webnine.suryafishadda.v5.welcome;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class WelcomeSmsServiceTest {
    @Test void keyIsDigitsOnly() { assertEquals("welcome.sent.918217740188", WelcomeSmsService.key("+91 82177-40188")); assertEquals("welcome.sent.", WelcomeSmsService.key(null)); }
    @Test void textNamesTheHotelAndVersion() { String t = WelcomeSmsService.text("Surya Fish Adda", "5.1.0"); assertTrue(t.contains("Surya Fish Adda") && t.contains("5.1.0")); assertTrue(t.length() < 160); }
}
