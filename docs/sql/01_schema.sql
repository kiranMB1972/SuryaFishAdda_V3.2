-- Surya Fish Adda V1.2 - MySQL schema (the app creates the same tables itself: spring.jpa.hibernate.ddl-auto=update)
-- Use this file only to build the database by hand or to compare with what the app made.
CREATE TABLE IF NOT EXISTS app_user (
  username VARCHAR(40) NOT NULL PRIMARY KEY,
  password_hash VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL,
  display_name VARCHAR(80), phone VARCHAR(16),
  active BIT NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS menu_item (
  code VARCHAR(40) NOT NULL PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  price DECIMAL(10,2) NOT NULL, cost DECIMAL(10,2) NOT NULL,
  available BIT NOT NULL DEFAULT 1,
  name_kn VARCHAR(600), name_ta VARCHAR(600), name_te VARCHAR(600), name_ml VARCHAR(600),
  name_ur VARCHAR(600), name_ar VARCHAR(600), name_fa VARCHAR(600), name_en VARCHAR(600),
  name_es VARCHAR(600), name_fr VARCHAR(600),
  name_hi VARCHAR(600)                         -- V1.3 Hindi; Tulu and Konkani reuse name_kn
);
CREATE TABLE IF NOT EXISTS daily_counter (
  business_date DATE NOT NULL PRIMARY KEY,
  last_token INT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS booking (
  token_no INT NOT NULL,
  booked_at DATETIME(3) NOT NULL,                 -- shown as DD-Mon-YYYY HH:MM:SS:MS
  business_date DATE NOT NULL,
  mode VARCHAR(20) NOT NULL, status VARCHAR(20) NOT NULL, payment_method VARCHAR(20),
  paid BIT NOT NULL DEFAULT 0, payment_claimed BIT NOT NULL DEFAULT 0,
  upi_ref VARCHAR(40), upi_payee VARCHAR(40),
  customer_key VARCHAR(36),
  razorpay_order_id VARCHAR(40), razorpay_payment_id VARCHAR(40),
  phone VARCHAR(16), customer_name VARCHAR(80), lang VARCHAR(5),
  address_text VARCHAR(500), landmark VARCHAR(200),
  lat DOUBLE, lng DOUBLE, distance_metres DOUBLE, maps_link VARCHAR(200),
  items_total DECIMAL(10,2), delivery_charge DECIMAL(10,2), grand_total DECIMAL(10,2),
  created_by VARCHAR(40), updated_at DATETIME(6),
  PRIMARY KEY (token_no, booked_at),
  UNIQUE KEY uk_booking_day_token (business_date, token_no),   -- a token number can never repeat on a day
  UNIQUE KEY ix_booking_key (customer_key),
  KEY ix_booking_day (business_date), KEY ix_booking_phone (phone)
);
CREATE TABLE IF NOT EXISTS booking_item (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  token_no INT NOT NULL, booked_at DATETIME(3) NOT NULL,
  menu_code VARCHAR(40) NOT NULL, name_en VARCHAR(120), qty INT NOT NULL,
  unit_price DECIMAL(10,2), unit_cost DECIMAL(10,2), line_total DECIMAL(10,2),
  CONSTRAINT fk_item_booking FOREIGN KEY (token_no, booked_at) REFERENCES booking (token_no, booked_at)
);
CREATE TABLE IF NOT EXISTS pending_order (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  phone VARCHAR(16) NOT NULL, lang VARCHAR(5),
  items_json LONGTEXT NOT NULL,
  lat DOUBLE, lng DOUBLE, accuracy_metres DOUBLE, distance_metres DOUBLE,
  address_text VARCHAR(500), landmark VARCHAR(200), customer_name VARCHAR(80),
  created_at DATETIME(6), deadline DATETIME(6),
  state VARCHAR(30) NOT NULL, token_no INT, business_date DATE,
  KEY ix_pending_state (state, deadline)
);
CREATE TABLE IF NOT EXISTS expense (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  business_date DATE NOT NULL, category VARCHAR(40) NOT NULL,
  amount DECIMAL(10,2) NOT NULL, note VARCHAR(200), created_by VARCHAR(40), created_at DATETIME(6),
  KEY ix_expense_day (business_date)
);
CREATE TABLE IF NOT EXISTS welcome_line (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  lang VARCHAR(5) NOT NULL, line_no INT NOT NULL, text VARCHAR(300) NOT NULL,
  updated_by VARCHAR(40), updated_at DATETIME(6),
  UNIQUE KEY uk_welcome_lang_line (lang, line_no)
);
CREATE TABLE IF NOT EXISTS app_setting (
  setting_key VARCHAR(60) NOT NULL PRIMARY KEY,
  setting_value VARCHAR(1000), updated_by VARCHAR(40), updated_at DATETIME(6)
);


-- ==== V4.0 / V4.1 tables (also created automatically at start-up by DispatchSchema; run this in DBeaver if you want them now) ====
CREATE TABLE IF NOT EXISTS dispatch_outbox (id VARCHAR(36) NOT NULL PRIMARY KEY, dedupe_key VARCHAR(80) NOT NULL, grp VARCHAR(8) NOT NULL, kind VARCHAR(40), target VARCHAR(120),
  subject VARCHAR(160), body VARCHAR(1000) NOT NULL, status VARCHAR(10) NOT NULL, channel VARCHAR(30), attempts INT NOT NULL, next_attempt_at DATETIME(6) NOT NULL,
  last_error VARCHAR(300), created_at DATETIME(6) NOT NULL, sent_at DATETIME(6), CONSTRAINT ux_outbox_key UNIQUE (dedupe_key));
CREATE TABLE IF NOT EXISTS booking_retest (customer_key VARCHAR(36) NOT NULL PRIMARY KEY, business_date DATE NOT NULL, token_no INT NOT NULL, state VARCHAR(12) NOT NULL,
  upi_ref VARCHAR(40), claimed_at DATETIME(6), confirmed_at DATETIME(6));
