package com.webnine.suryafishadda.v24.radio;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * V2.4: a tiny, safe reader for a JSON ARRAY OF FLAT OBJECTS (the radio directory's answer) -> one map per object, every value as text
 * (numbers / true / false as written, null as ""). Nested objects or arrays inside an object are skipped. Broken input never throws:
 * whatever was read before the break is returned. Plain Java, no library (so the rules stay testable without Spring).
 */
final class MiniJson {
    private MiniJson() {}

    static List<Map<String, String>> flatObjects(String json) {
        List<Map<String, String>> out = new ArrayList<>();
        if (json == null) return out;
        int[] i = {0};
        try {
            skipWs(json, i);
            if (i[0] >= json.length() || json.charAt(i[0]) != '[') return out;
            i[0]++;
            while (true) {
                skipWs(json, i);
                if (i[0] >= json.length() || json.charAt(i[0]) == ']') break;
                if (json.charAt(i[0]) == ',') { i[0]++; continue; }
                if (json.charAt(i[0]) != '{') { skipValue(json, i); continue; }
                out.add(object(json, i));
            }
        } catch (RuntimeException e) { /* broken tail: keep what was read */ }
        return out;
    }

    private static Map<String, String> object(String s, int[] i) {
        Map<String, String> m = new LinkedHashMap<>();
        i[0]++;                                                     // {
        while (true) {
            skipWs(s, i);
            char c = s.charAt(i[0]);
            if (c == '}') { i[0]++; return m; }
            if (c == ',') { i[0]++; continue; }
            String key = string(s, i);
            skipWs(s, i);
            if (s.charAt(i[0]) != ':') throw new IllegalStateException("colon");
            i[0]++;
            skipWs(s, i);
            char v = s.charAt(i[0]);
            if (v == '"') m.put(key, string(s, i));
            else if (v == '{' || v == '[') skipValue(s, i);
            else {
                int st = i[0];
                while (i[0] < s.length() && ",}] \t\r\n".indexOf(s.charAt(i[0])) < 0) i[0]++;
                String raw = s.substring(st, i[0]);
                m.put(key, raw.equals("null") ? "" : raw);
            }
        }
    }

    private static String string(String s, int[] i) {
        if (s.charAt(i[0]) != '"') throw new IllegalStateException("string");
        StringBuilder b = new StringBuilder();
        i[0]++;
        while (true) {
            char c = s.charAt(i[0]++);
            if (c == '"') return b.toString();
            if (c != '\\') { b.append(c); continue; }
            char n = s.charAt(i[0]++);
            switch (n) {
                case 'n', 'r', 't' -> b.append(' ');
                case 'u' -> { b.append((char) Integer.parseInt(s.substring(i[0], i[0] + 4), 16)); i[0] += 4; }
                default -> b.append(n);
            }
        }
    }

    private static void skipValue(String s, int[] i) {
        int depth = 0;
        boolean str = false;
        while (i[0] < s.length()) {
            char c = s.charAt(i[0]++);
            if (str) { if (c == '\\') i[0]++; else if (c == '"') str = false; continue; }
            if (c == '"') str = true;
            else if (c == '{' || c == '[') depth++;
            else if (c == '}' || c == ']') { depth--; if (depth <= 0) return; }
            else if (c == ',' && depth == 0) { i[0]--; return; }
        }
    }

    private static void skipWs(String s, int[] i) { while (i[0] < s.length() && Character.isWhitespace(s.charAt(i[0]))) i[0]++; }
}
