package com.webnine.suryafishadda.service;

import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

/** Only a signature made with the secret marks a booking paid. */
class RazorpaySignatureTest {
    static String sign(String payload, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
    }

    @Test void rightSignatureIsAccepted() throws Exception {
        String sig = sign("order_ABC|pay_XYZ", "s3cret");
        assertTrue(RazorpayService.signatureOk("order_ABC|pay_XYZ", sig, "s3cret"));
    }

    @Test void wrongSignatureIsRefused() throws Exception {
        String sig = sign("order_ABC|pay_XYZ", "other-secret");
        assertFalse(RazorpayService.signatureOk("order_ABC|pay_XYZ", sig, "s3cret"));
        assertFalse(RazorpayService.signatureOk("order_ABC|pay_OTHER", sign("order_ABC|pay_XYZ", "s3cret"), "s3cret"));
    }
}
