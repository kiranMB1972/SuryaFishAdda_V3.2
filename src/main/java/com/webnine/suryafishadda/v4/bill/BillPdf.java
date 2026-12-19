package com.webnine.suryafishadda.v4.bill;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * V4.0 - the customer's bill as a small one-page PDF, written by hand (no library: the app stays light).
 * Helvetica only, so text is plain English (dish names in English) and money is written "Rs". Pure and unit-tested.
 */
public final class BillPdf {
    private BillPdf() { }

    /** One printed line: left text, right text (amount). */
    public record Row(String left, String right) { }

    /** Everything the bill shows. */
    public record Bill(String hotel, String place, int token, String stamp, String status, String payment,
                       List<Row> items, BigDecimal itemsTotal, BigDecimal delivery, BigDecimal grand, BigDecimal testPaid, BigDecimal net, boolean paid) { }

    static String money(BigDecimal v) { return "Rs " + (v == null ? "0.00" : v.setScale(2, java.math.RoundingMode.HALF_UP).toPlainString()); }

    /** PDF string literal: Latin-1 only, ( ) \ escaped, anything else becomes '?'. */
    static String esc(String s) {
        StringBuilder b = new StringBuilder();
        for (char c : (s == null ? "" : s).toCharArray()) {
            if (c == '(' || c == ')' || c == '\\') b.append('\\').append(c);
            else if (c >= 32 && c < 127) b.append(c);
            else b.append('?');
        }
        return b.toString();
    }

    public static byte[] render(Bill b) {
        List<String> ops = new ArrayList<>();
        int w = 420, lines = Math.min(b.items().size(), 40);
        int h = 330 + lines * 16;
        int y = h - 40;
        ops.add(text("F2", 18, 30, y, b.hotel())); y -= 18;
        ops.add(text("F1", 9, 30, y, b.place())); y -= 26;
        ops.add(text("F2", 14, 30, y, "Bill - token " + b.token())); y -= 16;
        ops.add(text("F1", 10, 30, y, b.stamp() + "   " + b.status() + (b.payment() == null || b.payment().isBlank() ? "" : "   paid by " + b.payment()))); y -= 12;
        ops.add(line(30, y, w - 30)); y -= 16;
        for (int i = 0; i < lines; i++) {
            Row r = b.items().get(i);
            ops.add(text("F1", 11, 30, y, r.left())); ops.add(textRight("F1", 11, w - 30, y, r.right())); y -= 16;
        }
        if (b.items().size() > lines) { ops.add(text("F1", 10, 30, y, "... and " + (b.items().size() - lines) + " more lines")); y -= 16; }
        ops.add(line(30, y + 4, w - 30)); y -= 10;
        ops.add(text("F1", 11, 30, y, "Items total")); ops.add(textRight("F1", 11, w - 30, y, money(b.itemsTotal()))); y -= 16;
        if (b.delivery() != null && b.delivery().signum() > 0) { ops.add(text("F1", 11, 30, y, "Delivery")); ops.add(textRight("F1", 11, w - 30, y, money(b.delivery()))); y -= 16; }
        ops.add(text("F2", 12, 30, y, "Bill total")); ops.add(textRight("F2", 12, w - 30, y, money(b.grand()))); y -= 18;
        if (b.testPaid() != null && b.testPaid().signum() > 0) {
            ops.add(text("F1", 11, 30, y, "Less: Rs 1 UPI test already paid")); ops.add(textRight("F1", 11, w - 30, y, "- " + money(b.testPaid()))); y -= 18;
        }
        ops.add(text("F2", 13, 30, y, b.paid() ? "Net amount PAID" : "Net amount to pay")); ops.add(textRight("F2", 13, w - 30, y, money(b.net()))); y -= 30;
        ops.add(text("F1", 9, 30, y, "Thank you. Powered by: WebNine Technology, Kollegal."));
        return assemble(String.join("\n", ops), w, h);
    }

    private static String text(String font, int size, int x, int y, String s) {
        return "BT /" + font + " " + size + " Tf " + x + " " + y + " Td (" + esc(s) + ") Tj ET";
    }

    /** Right-aligned text: Helvetica averages about 0.5 em per character, close enough for a bill. */
    private static String textRight(String font, int size, int xRight, int y, String s) {
        int x = xRight - (int) Math.round((s == null ? 0 : s.length()) * size * 0.52);
        return text(font, size, Math.max(x, 30), y, s);
    }

    private static String line(int x1, int y, int x2) { return "0.6 w " + x1 + " " + y + " m " + x2 + " " + y + " l S"; }

    static byte[] assemble(String content, int w, int h) {
        byte[] stream = content.getBytes(StandardCharsets.ISO_8859_1);
        List<String> objs = List.of(
                "<< /Type /Catalog /Pages 2 0 R >>",
                "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
                "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + w + " " + h + "] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
                "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
                "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();
        write(out, "%PDF-1.4\n");
        for (int i = 0; i < objs.size(); i++) { offsets.add(out.size()); write(out, (i + 1) + " 0 obj\n" + objs.get(i) + "\nendobj\n"); }
        offsets.add(out.size());
        write(out, "6 0 obj\n<< /Length " + stream.length + " >>\nstream\n");
        out.writeBytes(stream);
        write(out, "\nendstream\nendobj\n");
        int xref = out.size();
        StringBuilder x = new StringBuilder("xref\n0 " + (offsets.size() + 1) + "\n0000000000 65535 f \n");
        offsets.forEach(o -> x.append(String.format("%010d 00000 n \n", o)));
        x.append("trailer\n<< /Size ").append(offsets.size() + 1).append(" /Root 1 0 R >>\nstartxref\n").append(xref).append("\n%%EOF\n");
        write(out, x.toString());
        return out.toByteArray();
    }

    private static void write(ByteArrayOutputStream o, String s) { o.writeBytes(s.getBytes(StandardCharsets.ISO_8859_1)); }
}
