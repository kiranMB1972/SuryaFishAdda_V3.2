package com.webnine.suryafishadda.v4.payees;

import com.webnine.suryafishadda.config.FishAddaProperties;
import org.junit.jupiter.api.Test;

import java.io.InputStream;
import java.util.List;
import java.util.Properties;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;

/** V4 (owner, Dec 15 2026): payments go only to the real owners Pradeep and Suryakanth; the developer's number is never offered. */
class OwnerPayeesTest {
    static Properties props() throws Exception {
        Properties p = new Properties();
        try (InputStream in = OwnerPayeesTest.class.getClassLoader().getResourceAsStream("application.properties")) { p.load(in); }
        return p;
    }

    @Test void theOwnersAreThePayees() throws Exception {
        Properties p = props();
        assertEquals("Pradeep", p.getProperty("fishadda.upi.payees[0].name"));
        assertEquals("+919986100110", p.getProperty("fishadda.upi.payees[0].mobile"));
        assertEquals("Suryakanth", p.getProperty("fishadda.upi.payees[1].name"));
        assertEquals("+919845674576", p.getProperty("fishadda.upi.payees[1].mobile"));
    }

    @Test void testModeIsOffAndHasNoNumberByDefault() throws Exception {
        Properties p = props();
        assertEquals("${FISHADDA_UPI_TEST:false}", p.getProperty("fishadda.upi.test-mode"));
        assertEquals("${UPI_TEST_MOBILE:}", p.getProperty("fishadda.upi.test-payee.mobile"));
        boolean anyPayeeIsDeveloper = p.stringPropertyNames().stream()
                .filter(k -> k.startsWith("fishadda.upi."))
                .map(p::getProperty)
                .anyMatch(v -> v.contains("8217740188"));
        assertFalse(anyPayeeIsDeveloper, "the developer's number must not be a payment option");
    }

    @Test void testModeWithoutANumberStillShowsTheOwners() {
        var owners = List.of(new FishAddaProperties.Payee("Pradeep", "+919986100110", ""),
                new FishAddaProperties.Payee("Suryakanth", "+919845674576", ""));
        var upi = new FishAddaProperties.Upi(owners, true, new FishAddaProperties.Payee("Test", "", ""));
        assertEquals(Stream.of("Pradeep", "Suryakanth").toList(), upi.active().stream().map(FishAddaProperties.Payee::name).toList());
    }
}
