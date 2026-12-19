package com.webnine.suryafishadda.v21.bulkpay;

import java.util.Collection;
import java.util.Map;

/**
 * V2.1 bulk-order rules (plain Java, no Spring - quick to unit-test).
 * <ul>
 *   <li>More than {@link #NORMAL_MAX} plates in one order (one dish or all dishes together) is a BULK order.</li>
 *   <li>A bulk order is paid FIRST (UPI / Razorpay) - the kitchen sees "BULK - NOT PAID" until the money is confirmed.</li>
 *   <li>A bulk order may hold up to {@link #MAX_QTY} plates of one dish (the old limit was 50).</li>
 * </ul>
 */
public final class BulkRules {
    /** Up to this many plates is a normal order. */
    public static final int NORMAL_MAX = 10;
    /** The first bulk quantity - the bulk box opens with this number already typed. */
    public static final int BULK_FROM = NORMAL_MAX + 1;
    /** Highest quantity of one dish in one order (bulk). */
    public static final int MAX_QTY = 500;

    private BulkRules() {}

    /** Total plates of an order (code -> qty). Nulls and negative numbers count as 0. */
    public static int totalQty(Map<String, Integer> qtyByCode) {
        if (qtyByCode == null) return 0;
        return qtyByCode.values().stream().filter(q -> q != null && q > 0).mapToInt(Integer::intValue).sum();
    }

    /** Total plates from a list of quantities. */
    public static int totalQty(Collection<Integer> qtys) {
        if (qtys == null) return 0;
        return qtys.stream().filter(q -> q != null && q > 0).mapToInt(Integer::intValue).sum();
    }

    /** True when the order is a bulk order (must be paid first). */
    public static boolean isBulk(int totalQty) { return totalQty > NORMAL_MAX; }

    /** A quantity typed in the bulk box: kept between {@link #BULK_FROM} and {@link #MAX_QTY}. */
    public static int clampBulk(int typed) { return Math.max(BULK_FROM, Math.min(MAX_QTY, typed)); }

    /**
     * The kitchen / delivery guard: a bulk order that is not paid yet may only be cancelled - never cooked, readied,
     * sent out or served.
     * @param newStatus the status the admin wants (BookingStatus name)
     */
    public static boolean blocksStatus(int totalQty, boolean paid, String newStatus) {
        if (paid || !isBulk(totalQty) || newStatus == null) return false;
        return java.util.stream.Stream.of("PREPARING", "READY", "OUT_FOR_DELIVERY", "SERVED", "DELIVERED").anyMatch(newStatus::equals);
    }

    /** Server-side check for one order line. */
    public static boolean qtyAllowed(int qty) { return qty >= 1 && qty <= MAX_QTY; }
}
