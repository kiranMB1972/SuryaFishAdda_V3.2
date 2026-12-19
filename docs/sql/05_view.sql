SELECT * FROM booking WHERE business_date = CURDATE() ORDER BY token_no;
SELECT b.token_no, DATE_FORMAT(b.booked_at,'%d-%b-%Y %H:%i:%s') AS booked, b.mode, b.status, b.grand_total, b.paid
  FROM booking b WHERE b.business_date = CURDATE() ORDER BY b.token_no;
SELECT i.menu_code, SUM(i.qty) qty, SUM(i.line_total) sales, SUM(i.qty*i.unit_cost) cost
  FROM booking_item i JOIN booking b ON b.token_no=i.token_no AND b.booked_at=i.booked_at
  WHERE b.business_date = CURDATE() AND b.status <> 'CANCELLED' GROUP BY i.menu_code ORDER BY sales DESC;
SELECT * FROM daily_counter ORDER BY business_date DESC LIMIT 7;
SELECT category, SUM(amount) FROM expense WHERE business_date = CURDATE() GROUP BY category;
SELECT * FROM welcome_line ORDER BY lang, line_no;
SELECT setting_key, setting_value FROM app_setting;
SELECT code, price, cost, price-cost AS margin, available FROM menu_item ORDER BY sort_order;

-- V2.4 devotional radio settings (kept in app_setting, no new table): links, search results, ticks, day of the last search, per language
SELECT setting_key, setting_value, updated_by, updated_at FROM app_setting WHERE setting_key LIKE 'radio.%' ORDER BY setting_key;

-- V3.0 pronunciation rules (Latin-letter voices: how they SAY Kollegala etc.), per language, in app_setting
SELECT setting_key, setting_value, updated_by, updated_at FROM app_setting WHERE setting_key LIKE 'pronounce.%' ORDER BY setting_key;
-- V3.1: AIR stations the admin saved per state, and the YouTube songs links / daily search per language
SELECT setting_key, setting_value, updated_by, updated_at FROM app_setting WHERE setting_key LIKE 'radio.air.%' OR setting_key LIKE 'radio.songs.%' OR setting_key LIKE 'radio.sfound.%' ORDER BY setting_key;
