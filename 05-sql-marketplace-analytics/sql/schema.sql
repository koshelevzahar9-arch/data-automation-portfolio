PRAGMA foreign_keys = ON;

CREATE TABLE sellers (
  seller_id   INTEGER PRIMARY KEY,
  seller_name TEXT NOT NULL UNIQUE,
  marketplace TEXT NOT NULL CHECK (marketplace IN ('WB', 'Ozon')),
  tax_pct     REAL NOT NULL CHECK (tax_pct >= 0 AND tax_pct < 100)
);

CREATE TABLE products (
  sku            TEXT PRIMARY KEY,
  seller_id      INTEGER NOT NULL REFERENCES sellers(seller_id),
  product_name   TEXT NOT NULL,
  category       TEXT NOT NULL,
  purchase_cost  REAL NOT NULL CHECK (purchase_cost >= 0),
  commission_pct REAL NOT NULL CHECK (commission_pct >= 0 AND commission_pct < 100)
);

CREATE TABLE orders (
  order_id   INTEGER PRIMARY KEY,
  sku        TEXT NOT NULL REFERENCES products(sku),
  order_date TEXT NOT NULL, -- YYYY-MM-DD
  qty        INTEGER NOT NULL CHECK (qty > 0),
  unit_price REAL NOT NULL CHECK (unit_price > 0),
  status     TEXT NOT NULL CHECK (status IN ('delivered', 'returned', 'cancelled'))
);

CREATE INDEX idx_orders_date ON orders(order_date);
CREATE INDEX idx_orders_sku ON orders(sku);
CREATE INDEX idx_orders_status ON orders(status);
