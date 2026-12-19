-- Examples only. The app seeds the menu and the first admin by itself.
INSERT INTO menu_item (code, sort_order, price, cost, available, name_en)
VALUES ('FISH_FRY', 1, 120.00, 60.00, 1, 'Fish Fry');
INSERT INTO expense (business_date, category, amount, note, created_by, created_at)
VALUES (CURDATE(), 'Gas', 450.00, 'Cylinder', 'admin', NOW(6));
INSERT INTO welcome_line (lang, line_no, text, updated_by, updated_at)
VALUES ('en', 1, 'Welcome to Surya Fish Adda', 'admin', NOW(6));
INSERT INTO app_setting (setting_key, setting_value, updated_by, updated_at)
VALUES ('share.autoCloseMinutes', '3', 'admin', NOW(6));
-- Bookings and tokens are created only by the app (it locks daily_counter so no token repeats). Do not insert them by hand.
