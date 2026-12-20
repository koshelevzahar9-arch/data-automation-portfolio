SELECT 'DUPLICATE_ORDER_ID' AS check_name, COUNT(*) AS issue_count
FROM (
  SELECT order_id FROM raw_orders GROUP BY order_id HAVING COUNT(*) > 1
)
UNION ALL
SELECT 'NULL_CRITICAL_FIELD', COUNT(*)
FROM raw_orders
WHERE order_id IS NULL OR sku IS NULL OR order_date IS NULL
UNION ALL
SELECT 'ORPHANED_SKU_REF', COUNT(*)
FROM raw_orders o
LEFT JOIN raw_products p ON p.sku = o.sku
WHERE o.sku IS NOT NULL AND p.sku IS NULL
UNION ALL
SELECT 'NEGATIVE_QTY_OR_AMOUNT', COUNT(*)
FROM raw_orders
WHERE qty <= 0 OR amount <= 0
UNION ALL
SELECT 'FUTURE_ORDER_DATE', COUNT(*)
FROM raw_orders
WHERE order_date > '2026-12-20';
