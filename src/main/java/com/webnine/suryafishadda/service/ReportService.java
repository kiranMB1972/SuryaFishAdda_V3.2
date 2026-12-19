package com.webnine.suryafishadda.service;

import com.webnine.suryafishadda.config.FishAddaProperties;
import com.webnine.suryafishadda.domain.*;
import com.webnine.suryafishadda.repo.BookingRepository;
import com.webnine.suryafishadda.repo.ExpenseRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Clock;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * End-of-day accounts: sales, cost of the plates sold, day's expenses, profit or loss.
 *  1. Java works out the figures (always - the Admin screen shows them live);
 *  2. Java writes the day's raw data as CSV into reports\YYYY-MM-DD\;
 *  3. R (Rscript, when installed) reads those CSV files and writes eod_report.html + eod_chart.png
 *     (R never needs a database driver or the DB password). Without R, Java writes eod_report.html itself.
 */
@Service
public class ReportService {
    private static final Logger log = LoggerFactory.getLogger(ReportService.class);

    public record ItemSold(String code, String nameEn, int qty, BigDecimal sales, BigDecimal cost) {}

    public record Eod(String date, int bookings, int atHotel, int online, int cancelled,
                      BigDecimal itemSales, BigDecimal deliveryCharges, BigDecimal totalSales,
                      BigDecimal costOfFood, BigDecimal grossProfit, BigDecimal expenses, BigDecimal netProfit,
                      String result, BigDecimal unpaid, List<ItemSold> items, Map<String, BigDecimal> expensesByCategory) {}

    public record RunResult(Eod eod, String folder, List<String> files, boolean rUsed, String note) {}

    private final BookingRepository bookings;
    private final ExpenseRepository expenses;
    private final FishAddaProperties props;
    private final Clock clock;

    public ReportService(BookingRepository bookings, ExpenseRepository expenses, FishAddaProperties props, Clock clock) {
        this.bookings = bookings; this.expenses = expenses; this.props = props; this.clock = clock;
    }

    /** V1.2: the day's figures piped through Java Streams (filter -> map -> group -> reduce), no hand-written loops. */
    @Transactional(readOnly = true)
    public Eod eod(LocalDate day) {
        List<Booking> all = bookings.findByBusinessDateOrderByTokenNoAsc(day);
        List<Booking> live = all.stream().filter(b -> b.getStatus() != BookingStatus.CANCELLED).toList();
        int cancelled = all.size() - live.size();
        long online = live.stream().filter(b -> b.getMode() == OrderMode.ONLINE).count();

        BigDecimal itemSales = sum(live.stream().map(Booking::getItemsTotal));
        BigDecimal delivery = sum(live.stream().map(Booking::getDeliveryCharge));
        BigDecimal unpaid = sum(live.stream().filter(b -> !b.isPaid()).map(Booking::getGrandTotal));

        // one line per dish: qty, sales and cost summed with a grouping collector, biggest sellers first
        List<ItemSold> sold = live.stream()
                .flatMap(b -> b.getItems().stream())
                .collect(Collectors.groupingBy(BookingItem::getMenuCode, LinkedHashMap::new, Collectors.reducing(
                        (ItemSold) null,
                        i -> new ItemSold(i.getMenuCode(), i.getNameEn(), i.getQty(), nz(i.getLineTotal()),
                                nz(i.getUnitCost()).multiply(BigDecimal.valueOf(i.getQty()))),
                        (x, y) -> x == null ? y : new ItemSold(x.code(), x.nameEn(), x.qty() + y.qty(), x.sales().add(y.sales()), x.cost().add(y.cost())))))
                .values().stream()
                .sorted(Comparator.comparing(ItemSold::sales).reversed())
                .toList();
        BigDecimal cost = sum(sold.stream().map(ItemSold::cost));

        List<Expense> exps = expenses.findByBusinessDateOrderByIdAsc(day);
        Map<String, BigDecimal> byCat = exps.stream()
                .collect(Collectors.groupingBy(Expense::getCategory, TreeMap::new, Collectors.reducing(BigDecimal.ZERO, Expense::getAmount, BigDecimal::add)));
        BigDecimal exp = sum(exps.stream().map(Expense::getAmount));

        BigDecimal total = itemSales.add(delivery);
        BigDecimal gross = total.subtract(cost);
        BigDecimal net = gross.subtract(exp);
        String result = switch (net.signum()) { case 1 -> "PROFIT"; case -1 -> "LOSS"; default -> "BREAK-EVEN"; };
        return new Eod(BusinessRules.DAY.format(day), live.size(), (int) (live.size() - online), (int) online, cancelled, itemSales, delivery, total,
                cost, gross, exp, net, result, unpaid, sold, byCat);
    }

    private static BigDecimal sum(java.util.stream.Stream<BigDecimal> values) {
        return values.map(ReportService::nz).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /** Writes the CSV files and the HTML report (R when available). Called by the 22:15 timer and by the Admin "Make report" button.
        No transaction here on purpose: R may take a while and must not hold a database connection (items are loaded eagerly). */
    public RunResult run(LocalDate day) {
        Eod eod = eod(day);
        Path dir = Paths.get(props.eod().outputDir(), day.toString()).toAbsolutePath();
        List<String> files = new ArrayList<>();
        try {
            Files.createDirectories(dir);
            writeCsvs(day, eod, dir);
            files.addAll(List.of("bookings.csv", "booking_lines.csv", "expenses.csv", "summary.csv"));
        } catch (IOException e) {
            throw new IllegalStateException("Could not write report files in " + dir + ": " + e.getMessage(), e);
        }
        String note;
        boolean rUsed = runR(dir);
        if (rUsed) {
            note = "Report made with R";
            if (Files.exists(dir.resolve("eod_chart.png"))) files.add("eod_chart.png");
        } else {
            writeJavaHtml(eod, dir);
            note = "R (Rscript) not found - report made by the application itself. Install R to get the R chart.";
        }
        files.add("eod_report.html");
        log.info("EOD report {} -> {} ({})", eod.date(), dir, note);
        return new RunResult(eod, dir.toString(), files, rUsed, note);
    }

    public Path reportFile(LocalDate day, String name) {
        if (!name.matches("[a-z_]+\\.(csv|html|png)")) throw ApiException.bad("BAD_FILE", "Unknown report file");
        Path p = Paths.get(props.eod().outputDir(), day.toString(), name).toAbsolutePath();
        if (!Files.exists(p)) throw ApiException.notFound("NO_FILE", "Make the report first");
        return p;
    }

    public LocalDate today() { return BusinessRules.nowIndia(clock).toLocalDate(); }

    // ------------------------------------------------------------------------------------------------------------

    private void writeCsvs(LocalDate day, Eod eod, Path dir) throws IOException {
        StringBuilder b = new StringBuilder("date,token_no,booked_at,mode,status,payment,paid,items_total,delivery_charge,grand_total\n");
        StringBuilder l = new StringBuilder("date,token_no,status,menu_code,name_en,qty,unit_price,unit_cost,line_total\n");
        for (Booking x : bookings.findByBusinessDateOrderByTokenNoAsc(day)) {
            b.append(day).append(',').append(x.getTokenNo()).append(',').append(q(BusinessRules.format(x.getBookedAt()))).append(',')
             .append(x.getMode()).append(',').append(x.getStatus()).append(',').append(x.getPaymentMethod()).append(',').append(x.isPaid()).append(',')
             .append(nz(x.getItemsTotal())).append(',').append(nz(x.getDeliveryCharge())).append(',').append(nz(x.getGrandTotal())).append('\n');
            for (BookingItem i : x.getItems())
                l.append(day).append(',').append(x.getTokenNo()).append(',').append(x.getStatus()).append(',').append(i.getMenuCode()).append(',')
                 .append(q(i.getNameEn())).append(',').append(i.getQty()).append(',').append(nz(i.getUnitPrice())).append(',')
                 .append(nz(i.getUnitCost())).append(',').append(nz(i.getLineTotal())).append('\n');
        }
        StringBuilder e = new StringBuilder("date,category,amount,note\n");
        for (Expense x : expenses.findByBusinessDateOrderByIdAsc(day))
            e.append(day).append(',').append(q(x.getCategory())).append(',').append(x.getAmount()).append(',').append(q(x.getNote())).append('\n');
        String s = "metric,value\n" +
                "bookings," + eod.bookings() + "\nat_hotel," + eod.atHotel() + "\nonline," + eod.online() + "\ncancelled," + eod.cancelled() +
                "\nitem_sales," + eod.itemSales() + "\ndelivery_charges," + eod.deliveryCharges() + "\ntotal_sales," + eod.totalSales() +
                "\ncost_of_food," + eod.costOfFood() + "\ngross_profit," + eod.grossProfit() + "\nexpenses," + eod.expenses() +
                "\nnet_profit," + eod.netProfit() + "\nresult," + eod.result() + "\nunpaid," + eod.unpaid() + "\n";
        Files.writeString(dir.resolve("bookings.csv"), b, StandardCharsets.UTF_8);
        Files.writeString(dir.resolve("booking_lines.csv"), l, StandardCharsets.UTF_8);
        Files.writeString(dir.resolve("expenses.csv"), e, StandardCharsets.UTF_8);
        Files.writeString(dir.resolve("summary.csv"), s, StandardCharsets.UTF_8);
    }

    /** Runs reports\eod_report.R with Rscript. false when R is not installed or fails (never stops the app). */
    private boolean runR(Path dir) {
        long t0 = System.nanoTime();
        ProcessLog.info(ProcessLog.R, "report.start", "Rscript " + props.eod().rscript() + " -> " + dir);   // V2.0 process log
        try {
            Path script = Paths.get(props.eod().outputDir(), "eod_report.R").toAbsolutePath();
            try (InputStream in = new ClassPathResource("r/eod_report.R").getInputStream()) {
                Files.createDirectories(script.getParent());
                Files.copy(in, script, StandardCopyOption.REPLACE_EXISTING);
            }
            Process p = new ProcessBuilder(props.eod().rscript(), "--vanilla", script.toString(), dir.toString(), props.name())
                    .redirectErrorStream(true).redirectOutput(dir.resolve("r_log.txt").toFile()).start();
            if (!p.waitFor(90, TimeUnit.SECONDS)) { p.destroyForcibly(); log.warn("R report took too long - stopped"); ProcessLog.error(ProcessLog.R, "report.timeout", "R was stopped after 90 s; the Java report is used", (System.nanoTime() - t0) / 1_000_000); return false; }
            boolean ok = p.exitValue() == 0 && Files.exists(dir.resolve("eod_report.html"));
            long ms = (System.nanoTime() - t0) / 1_000_000;
            if (!ok) log.warn("R report failed (see {}), Java report used", dir.resolve("r_log.txt"));
            String rOut = ProcessLog.tail(dir.resolve("r_log.txt"), 6);                       // what R itself said, in the same log
            if (ok) ProcessLog.info(ProcessLog.R, "report.finish", "ok, eod_report.html made" + (rOut.isEmpty() ? "" : " | R said: " + rOut), ms);
            else ProcessLog.error(ProcessLog.R, "report.failed", "exit code " + p.exitValue() + ", the Java report is used" + (rOut.isEmpty() ? "" : " | R said: " + rOut), ms);
            return ok;
        } catch (IOException e) {
            log.info("Rscript not available ({}) - Java report used", e.getMessage());
            ProcessLog.warn(ProcessLog.R, "report.unavailable", "Rscript not found (" + e.getMessage() + "); the Java report is used", (System.nanoTime() - t0) / 1_000_000);
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            ProcessLog.warn(ProcessLog.R, "report.interrupted", "the application is stopping", (System.nanoTime() - t0) / 1_000_000);
            return false;
        }
    }

    private void writeJavaHtml(Eod r, Path dir) {
        StringBuilder rows = new StringBuilder();
        for (ItemSold i : r.items())
            rows.append("<tr><td>").append(esc(i.nameEn())).append("</td><td>").append(i.qty()).append("</td><td>").append(i.sales())
                .append("</td><td>").append(i.cost()).append("</td><td>").append(i.sales().subtract(i.cost())).append("</td></tr>");
        StringBuilder exp = new StringBuilder();
        r.expensesByCategory().forEach((k, v) -> exp.append("<tr><td>").append(esc(k)).append("</td><td>").append(v).append("</td></tr>"));
        String colour = r.netProfit().signum() >= 0 ? "#0a7d32" : "#b3261e";
        String margin = r.totalSales().signum() == 0 ? "0" : r.netProfit().multiply(BigDecimal.valueOf(100)).divide(r.totalSales(), 1, RoundingMode.HALF_UP).toPlainString();
        String html = "<!DOCTYPE html><html><head><meta charset='utf-8'><title>EOD " + r.date() + "</title><style>"
                + "body{font-family:'Segoe UI',Arial,sans-serif;margin:24px;color:#1b2b3a}h1{color:#0b5c7a}table{border-collapse:collapse;margin:12px 0}"
                + "td,th{border:1px solid #c9d6df;padding:6px 10px;text-align:right}td:first-child,th:first-child{text-align:left}th{background:#e8f3f7}"
                + ".big{font-size:28px;font-weight:700;color:" + colour + "}</style></head><body>"
                + "<h1>" + esc(props.name()) + " - End of day report</h1><p>" + esc(props.address()) + "<br>Business date: <b>" + r.date() + "</b></p>"
                + "<p class='big'>" + r.result() + ": Rs. " + r.netProfit() + " (" + margin + "% of sales)</p>"
                + "<table><tr><th>Figure</th><th>Rs.</th></tr>"
                + "<tr><td>Bookings (at hotel / online / cancelled)</td><td>" + r.bookings() + " (" + r.atHotel() + " / " + r.online() + " / " + r.cancelled() + ")</td></tr>"
                + "<tr><td>Food sales</td><td>" + r.itemSales() + "</td></tr><tr><td>Delivery charges</td><td>" + r.deliveryCharges() + "</td></tr>"
                + "<tr><td><b>Total sales</b></td><td><b>" + r.totalSales() + "</b></td></tr><tr><td>Cost of food sold</td><td>" + r.costOfFood() + "</td></tr>"
                + "<tr><td>Gross profit</td><td>" + r.grossProfit() + "</td></tr><tr><td>Expenses</td><td>" + r.expenses() + "</td></tr>"
                + "<tr><td><b>Net profit / loss</b></td><td><b>" + r.netProfit() + "</b></td></tr><tr><td>Not yet paid</td><td>" + r.unpaid() + "</td></tr></table>"
                + "<h2>Items sold</h2><table><tr><th>Item</th><th>Qty</th><th>Sales</th><th>Cost</th><th>Margin</th></tr>" + rows + "</table>"
                + "<h2>Expenses</h2><table><tr><th>Category</th><th>Rs.</th></tr>" + exp + "</table>"
                + "<p style='color:#667;font-size:12px'>Made by the application (R not installed). WebNine Technology, Kollegal.</p></body></html>";
        try {
            Files.writeString(dir.resolve("eod_report.html"), html, StandardCharsets.UTF_8);
        } catch (IOException e) {
            log.warn("could not write HTML report: {}", e.getMessage());
        }
    }

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
    private static String q(String s) { return s == null ? "" : "\"" + s.replace("\"", "\"\"") + "\""; }
    private static String esc(String s) { return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"); }
}
