INSERT INTO sellers (seller_id, seller_name, marketplace, tax_pct) VALUES
  (1, 'ИП ДекорАрт', 'Ozon', 6.0),
  (2, 'ООО СветПро', 'WB', 6.0),
  (3, 'ИП ТекстильДом', 'WB', 6.0);

INSERT INTO products (sku, seller_id, product_name, category, purchase_cost, commission_pct) VALUES
  ('OZ-VASE-01', 1, 'Ваза керамическая Sand', 'Декор', 520, 18.0),
  ('OZ-CND-02',  1, 'Набор свечей 4 шт', 'Декор', 310, 18.0),
  ('WB-LMP-01',  2, 'Лампа настольная LED', 'Освещение', 780, 22.0),
  ('WB-LFT-02',  2, 'Светильник Loft', 'Освещение', 1200, 22.0),
  ('WB-PLD-01',  3, 'Плед вязаный 150x200', 'Текстиль', 920, 24.0),
  ('WB-TWL-02',  3, 'Набор полотенец 3 шт', 'Текстиль', 450, 24.0);

INSERT INTO orders (order_id, sku, order_date, qty, unit_price, status) VALUES
  -- October 2026
  (1001, 'WB-LMP-01',  '2026-10-05', 10, 2200, 'delivered'),
  (1002, 'OZ-VASE-01', '2026-10-12', 15, 1600, 'delivered'),
  (1003, 'WB-PLD-01',  '2026-10-18',  8, 2500, 'delivered'),
  (1004, 'WB-PLD-01',  '2026-10-20',  2, 2500, 'returned'),
  (1005, 'OZ-CND-02',  '2026-10-25', 12, 1100, 'delivered'),
  (1006, 'WB-TWL-02',  '2026-10-28',  4, 1300, 'cancelled'),
  -- November 2026
  (1007, 'WB-LFT-02',  '2026-11-03',  9, 3400, 'delivered'),
  (1008, 'WB-LMP-01',  '2026-11-11', 14, 2200, 'delivered'),
  (1009, 'OZ-VASE-01', '2026-11-16', 18, 1600, 'delivered'),
  (1010, 'OZ-VASE-01', '2026-11-19',  2, 1600, 'returned'),
  (1011, 'WB-PLD-01',  '2026-11-22',  6, 2500, 'delivered'),
  (1012, 'OZ-CND-02',  '2026-11-27', 10, 1100, 'delivered'),
  -- December 2026
  (1013, 'WB-LFT-02',  '2026-12-02', 12, 3400, 'delivered'),
  (1014, 'WB-LMP-01',  '2026-12-06', 16, 2200, 'delivered'),
  (1015, 'OZ-VASE-01', '2026-12-09', 20, 1650, 'delivered'),
  (1016, 'WB-PLD-01',  '2026-12-12', 11, 2550, 'delivered'),
  (1017, 'WB-TWL-02',  '2026-12-14',  9, 1350, 'delivered'),
  (1018, 'WB-LFT-02',  '2026-12-15',  1, 3400, 'returned');
