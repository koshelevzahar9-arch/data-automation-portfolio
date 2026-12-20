-- Intentionally permissive staging schema to simulate raw imported data
CREATE TABLE raw_products (sku TEXT, title TEXT);
CREATE TABLE raw_orders (order_id TEXT, sku TEXT, qty INTEGER, amount REAL, order_date TEXT);

INSERT INTO raw_products VALUES
  ('SKU-1', 'Кружка'),
  ('SKU-2', 'Лампа');

INSERT INTO raw_orders VALUES
  ('O-1', 'SKU-1', 2, 1000, '2026-12-18'),  -- valid
  ('O-1', 'SKU-1', 2, 1000, '2026-12-18'),  -- duplicate order_id
  ('O-2', NULL,    1,  500, '2026-12-19'),  -- null SKU
  ('O-3', 'SKU-9', 1,  700, '2026-12-19'),  -- orphaned FK
  ('O-4', 'SKU-2', -1, 300, '2026-12-19'),  -- negative qty
  ('O-5', 'SKU-2', 1,  400, '2027-05-01');  -- future date
