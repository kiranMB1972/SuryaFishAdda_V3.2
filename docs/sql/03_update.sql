UPDATE menu_item SET price = 130.00, cost = 65.00 WHERE code = 'FISH_FRY';
UPDATE menu_item SET available = 0 WHERE code = 'CRAB_MASALA';          -- sold out today
UPDATE booking SET status = 'DELIVERED', updated_at = NOW(6) WHERE business_date = CURDATE() AND token_no = 7;
UPDATE booking SET paid = 1, payment_method = 'UPI' WHERE business_date = CURDATE() AND token_no = 7;
UPDATE welcome_line SET text = 'Your orders are our service', updated_at = NOW(6) WHERE lang = 'en' AND line_no = 2;
UPDATE app_setting SET setting_value = '5' WHERE setting_key = 'share.autoCloseMinutes';
