# ==========================================================================================
#  Surya Fish Adda - End of day profit / loss report (R)
#  Run automatically by the application after closing (and by Admin > "Make report").
#  Usage: Rscript --vanilla eod_report.R <report folder> "<hotel name>"
#  Reads the CSV files the application wrote into the folder; uses BASE R ONLY (no packages to
#  install, works offline). Writes eod_report.html and eod_chart.png into the same folder.
# ==========================================================================================
args <- commandArgs(trailingOnly = TRUE)
if (length(args) < 1) stop("report folder missing")
dir   <- args[1]
hotel <- if (length(args) >= 2) args[2] else "Surya Fish Adda"

rd <- function(f) {
  p <- file.path(dir, f)
  if (!file.exists(p)) return(data.frame())
  read.csv(p, stringsAsFactors = FALSE, encoding = "UTF-8")
}
bookings <- rd("bookings.csv")
lines    <- rd("booking_lines.csv")
expenses <- rd("expenses.csv")

live  <- if (nrow(bookings)) bookings[bookings$status != "CANCELLED", ] else bookings
llive <- if (nrow(lines)) lines[lines$status != "CANCELLED", ] else lines

num <- function(x) if (length(x)) sum(as.numeric(x), na.rm = TRUE) else 0
item_sales   <- num(live$items_total)
delivery     <- num(live$delivery_charge)
total_sales  <- item_sales + delivery
cost_of_food <- if (nrow(llive)) num(llive$unit_cost * llive$qty) else 0
gross        <- total_sales - cost_of_food
exp_total    <- num(expenses$amount)
net          <- gross - exp_total
result       <- if (net > 0) "PROFIT" else if (net < 0) "LOSS" else "BREAK-EVEN"
margin       <- if (total_sales > 0) round(100 * net / total_sales, 1) else 0
unpaid       <- if (nrow(live)) num(live$grand_total[!as.logical(live$paid)]) else 0
day          <- if (nrow(bookings)) bookings$date[1] else basename(dir)

# ---- items sold ----
if (nrow(llive)) {
  llive$cost <- llive$unit_cost * llive$qty
  items <- aggregate(cbind(qty, line_total, cost) ~ name_en, data = llive, FUN = sum)
  items <- items[order(-items$line_total), ]
} else items <- data.frame(name_en = character(), qty = numeric(), line_total = numeric(), cost = numeric())

# ---- hourly sales (for the chart) ----
hours <- rep(0, 24)
if (nrow(live)) {
  h <- as.integer(substr(live$booked_at, 13, 14))          # "07-Dec-2026 13:10:05:123" -> 13
  for (i in seq_along(h)) if (!is.na(h[i])) hours[h[i] + 1] <- hours[h[i] + 1] + as.numeric(live$grand_total[i])
}

# ---- chart ----
png(file.path(dir, "eod_chart.png"), width = 1000, height = 420, res = 100)
par(mfrow = c(1, 2), mar = c(4, 4, 3, 1))
barplot(hours[7:22], names.arg = 6:21, col = "#1f8fb3", border = NA,
        main = "Sales by hour (Rs.)", xlab = "Hour (6 AM - 10 PM)", ylab = "Rs.")
vals <- c(total_sales, cost_of_food, exp_total, net)
barplot(vals, names.arg = c("Sales", "Food cost", "Expenses", result),
        col = c("#1f8fb3", "#e0a030", "#8a8f98", if (net >= 0) "#1b9e4b" else "#c0392b"),
        border = NA, main = paste("Day result:", result), ylab = "Rs.")
abline(h = 0, col = "#444")
invisible(dev.off())

# ---- HTML ----
esc <- function(s) gsub("<", "&lt;", gsub("&", "&amp;", s))
fmt <- function(x) formatC(x, format = "f", digits = 2, big.mark = ",")
rows <- if (nrow(items)) paste0("<tr><td>", esc(items$name_en), "</td><td>", items$qty, "</td><td>", fmt(items$line_total),
                                "</td><td>", fmt(items$cost), "</td><td>", fmt(items$line_total - items$cost), "</td></tr>", collapse = "") else ""
erows <- if (nrow(expenses)) {
  e <- aggregate(amount ~ category, data = expenses, FUN = sum)
  paste0("<tr><td>", esc(e$category), "</td><td>", fmt(e$amount), "</td></tr>", collapse = "")
} else ""
colour <- if (net >= 0) "#0a7d32" else "#b3261e"
html <- paste0(
  "<!DOCTYPE html><html><head><meta charset='utf-8'><title>EOD ", day, "</title><style>",
  "body{font-family:'Segoe UI',Arial,sans-serif;margin:24px;color:#1b2b3a}h1{color:#0b5c7a}",
  "table{border-collapse:collapse;margin:12px 0}td,th{border:1px solid #c9d6df;padding:6px 10px;text-align:right}",
  "td:first-child,th:first-child{text-align:left}th{background:#e8f3f7}.big{font-size:28px;font-weight:700;color:", colour, "}</style></head><body>",
  "<h1>", esc(hotel), " - End of day report</h1><p>Business date: <b>", day, "</b></p>",
  "<p class='big'>", result, ": Rs. ", fmt(net), " (", margin, "% of sales)</p>",
  "<img src='eod_chart.png' style='max-width:100%' alt='chart'>",
  "<table><tr><th>Figure</th><th>Rs.</th></tr>",
  "<tr><td>Bookings (cancelled)</td><td>", nrow(live), " (", nrow(bookings) - nrow(live), ")</td></tr>",
  "<tr><td>Food sales</td><td>", fmt(item_sales), "</td></tr><tr><td>Delivery charges</td><td>", fmt(delivery), "</td></tr>",
  "<tr><td><b>Total sales</b></td><td><b>", fmt(total_sales), "</b></td></tr><tr><td>Cost of food sold</td><td>", fmt(cost_of_food), "</td></tr>",
  "<tr><td>Gross profit</td><td>", fmt(gross), "</td></tr><tr><td>Expenses</td><td>", fmt(exp_total), "</td></tr>",
  "<tr><td><b>Net profit / loss</b></td><td><b>", fmt(net), "</b></td></tr><tr><td>Not yet paid</td><td>", fmt(unpaid), "</td></tr></table>",
  "<h2>Items sold</h2><table><tr><th>Item</th><th>Qty</th><th>Sales</th><th>Cost</th><th>Margin</th></tr>", rows, "</table>",
  "<h2>Expenses</h2><table><tr><th>Category</th><th>Rs.</th></tr>", erows, "</table>",
  "<p style='color:#667;font-size:12px'>Made with R ", R.version$major, ".", R.version$minor, ". WebNine Technology, Kollegal.</p></body></html>")
writeLines(html, file.path(dir, "eod_report.html"), useBytes = TRUE)
cat("EOD report written:", file.path(dir, "eod_report.html"), "\n")
