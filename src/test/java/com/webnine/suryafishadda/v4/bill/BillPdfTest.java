package com.webnine.suryafishadda.v4.bill;

import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class BillPdfTest {
    private static final Logger log = LoggerFactory.getLogger(BillPdfTest.class);

    @Test void makesAValidSmallPdfWithTheNetAmount() {
        var bill = new BillPdf.Bill("Surya Fish Adda", "Kollegala", 7, "16-12-2026 13:10", "PAID", "UPI",
                List.of(new BillPdf.Row("2 x Fish (curry)", "Rs 200.00")), new BigDecimal("200"), new BigDecimal("50"),
                new BigDecimal("250"), new BigDecimal("1"), new BigDecimal("249"), true);
        byte[] pdf = BillPdf.render(bill);
        String s = new String(pdf, StandardCharsets.ISO_8859_1);
        assertTrue(s.startsWith("%PDF-1.4"));
        assertTrue(s.contains("%%EOF"));
        assertTrue(s.contains("Rs 249.00"));
        assertTrue(s.contains("Less: Rs 1 UPI test"));
        assertTrue(pdf.length < 5000);
        log.info("bill pdf {} bytes", pdf.length);
    }

    @Test void escapesBracketsAndNonLatinText() {
        assertEquals("a\\(b\\)c?", BillPdf.esc("a(b)cಕ"));
    }

    @Test void noTestLineWhenNoRs1WasPaid() {
        var bill = new BillPdf.Bill("H", "P", 1, "x", "PAID", "", List.of(), BigDecimal.TEN, BigDecimal.ZERO, BigDecimal.TEN, BigDecimal.ZERO, BigDecimal.TEN, true);
        assertFalse(new String(BillPdf.render(bill), StandardCharsets.ISO_8859_1).contains("Less: Rs 1"));
    }

    @Test void billLinkRules() {
        assertEquals("https://x.onrender.com", BillRules.cleanBase(" https://x.onrender.com/ "));
        assertEquals("", BillRules.cleanBase("localhost"));
        assertEquals("https://x/api/v4/bill/K", BillRules.billUrl("https://x", "K"));
        assertTrue(BillRules.billSms("H", 3, "https://x", "K").contains("https://x/api/v4/bill/K"));
    }
}
