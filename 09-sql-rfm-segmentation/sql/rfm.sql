WITH raw_rfm AS (
  SELECT
    customer_id,
    CAST(julianday('2026-12-20') - julianday(MAX(tx_date)) AS INTEGER) AS recency_days,
    COUNT(*) AS frequency,
    ROUND(SUM(amount_rub), 2) AS monetary_rub
  FROM transactions
  GROUP BY customer_id
),
scored AS (
  SELECT
    customer_id,
    recency_days,
    frequency,
    monetary_rub,
    CASE WHEN recency_days <= 15 THEN 3 WHEN recency_days <= 60 THEN 2 ELSE 1 END AS r_score,
    CASE WHEN frequency >= 3 THEN 3 WHEN frequency = 2 THEN 2 ELSE 1 END AS f_score,
    CASE WHEN monetary_rub >= 15000 THEN 3 WHEN monetary_rub >= 5000 THEN 2 ELSE 1 END AS m_score
  FROM raw_rfm
)
SELECT
  customer_id,
  recency_days,
  frequency,
  monetary_rub,
  (r_score || f_score || m_score) AS rfm_code,
  CASE
    WHEN r_score = 3 AND f_score = 3 AND m_score = 3 THEN 'Champion'
    WHEN r_score >= 2 AND f_score >= 2 THEN 'Loyal'
    WHEN r_score = 1 AND m_score >= 2 THEN 'At Risk'
    WHEN r_score = 3 AND f_score = 1 THEN 'New Customer'
    ELSE 'Hibernating'
  END AS segment
FROM scored
ORDER BY monetary_rub DESC, customer_id ASC;
