-- 1. Monthly Revenue & MoM Growth (CTE + LAG window function)
WITH monthly AS (
  SELECT
    substr(order_date, 1, 7) AS month,
    SUM(CASE WHEN status = 'delivered' THEN qty * unit_price ELSE 0 END) AS delivered_revenue,
    SUM(CASE WHEN status = 'returned' THEN qty * unit_price ELSE 0 END) AS returned_revenue,
    COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered_orders
  FROM orders
  GROUP BY substr(order_date, 1, 7)
)
SELECT
  month,
  delivered_orders,
  ROUND(delivered_revenue, 2) AS delivered_revenue,
  ROUND(returned_revenue, 2) AS returned_revenue,
  LAG(delivered_revenue) OVER (ORDER BY month) AS prev_month_revenue,
  CASE
    WHEN LAG(delivered_revenue) OVER (ORDER BY month) IS NULL THEN NULL
    ELSE ROUND(
      (delivered_revenue - LAG(delivered_revenue) OVER (ORDER BY month)) * 100.0
      / LAG(delivered_revenue) OVER (ORDER BY month),
      2
    )
  END AS mom_growth_pct
FROM monthly
ORDER BY month;

-- 2. ABC Analysis of SKUs by Delivered Revenue (cumulative window sum)
WITH sku_rev AS (
  SELECT
    p.sku,
    p.product_name,
    p.category,
    SUM(o.qty * o.unit_price) AS revenue
  FROM orders o
  JOIN products p ON p.sku = o.sku
  WHERE o.status = 'delivered'
  GROUP BY p.sku, p.product_name, p.category
),
ranked AS (
  SELECT
    sku,
    product_name,
    category,
    revenue,
    SUM(revenue) OVER () AS total_revenue,
    SUM(revenue) OVER (ORDER BY revenue DESC, sku ASC) AS running_revenue
  FROM sku_rev
)
SELECT
  sku,
  product_name,
  ROUND(revenue, 2) AS revenue,
  ROUND(revenue * 100.0 / total_revenue, 2) AS share_pct,
  ROUND(running_revenue * 100.0 / total_revenue, 2) AS cumulative_pct,
  CASE
    WHEN (running_revenue - revenue) * 100.0 / total_revenue < 70 THEN 'A'
    WHEN (running_revenue - revenue) * 100.0 / total_revenue < 90 THEN 'B'
    ELSE 'C'
  END AS abc_class
FROM ranked
ORDER BY revenue DESC, sku ASC;

-- 3. Seller Ranking by Net Margin & Buyout Rate (DENSE_RANK)
WITH seller_metrics AS (
  SELECT
    s.seller_name,
    s.marketplace,
    SUM(CASE WHEN o.status = 'delivered' THEN o.qty ELSE 0 END) AS delivered_units,
    SUM(CASE WHEN o.status IN ('delivered', 'returned') THEN o.qty ELSE 0 END) AS shipped_units,
    SUM(CASE WHEN o.status = 'delivered' THEN o.qty * o.unit_price ELSE 0 END) AS revenue,
    SUM(CASE WHEN o.status = 'delivered' THEN o.qty * p.purchase_cost ELSE 0 END) AS cost,
    SUM(CASE WHEN o.status = 'delivered' THEN o.qty * o.unit_price * (p.commission_pct + s.tax_pct) / 100.0 ELSE 0 END) AS fees_and_tax
  FROM sellers s
  JOIN products p ON p.seller_id = s.seller_id
  JOIN orders o ON o.sku = p.sku
  GROUP BY s.seller_id, s.seller_name, s.marketplace
)
SELECT
  DENSE_RANK() OVER (ORDER BY (revenue - cost - fees_and_tax) DESC) AS profit_rank,
  seller_name,
  marketplace,
  ROUND(delivered_units * 100.0 / shipped_units, 2) AS buyout_pct,
  ROUND(revenue, 2) AS revenue,
  ROUND(revenue - cost - fees_and_tax, 2) AS net_profit
FROM seller_metrics
ORDER BY profit_rank, seller_name;
