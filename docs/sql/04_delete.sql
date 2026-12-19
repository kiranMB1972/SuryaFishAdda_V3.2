-- Bookings are business records: cancel them (status = 'CANCELLED') instead of deleting them.
DELETE FROM welcome_line WHERE lang = 'en';                  -- back to the built-in welcome words
DELETE FROM expense WHERE id = 1;
DELETE FROM pending_order WHERE state <> 'AWAITING_ADDRESS' AND created_at < NOW() - INTERVAL 1 DAY;
DELETE FROM menu_item WHERE code = 'OLD_DISH' AND code NOT IN (SELECT menu_code FROM booking_item);

-- V3.0: put one language's pronunciation rules back to the built-in defaults
-- DELETE FROM app_setting WHERE setting_key = 'pronounce.en';
-- V3.1: forget one state's AIR stations / one language's YouTube songs links
-- DELETE FROM app_setting WHERE setting_key = 'radio.air.tamil-nadu';
-- DELETE FROM app_setting WHERE setting_key = 'radio.songs.kn';
