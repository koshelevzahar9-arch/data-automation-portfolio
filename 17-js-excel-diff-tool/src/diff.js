function r2(n) {
  return Math.round(n * 100) / 100;
}

export function diffCatalogSnapshots(oldRows, newRows) {
  const oldMap = new Map(oldRows.map((r) => [String(r.sku).trim().toUpperCase(), r]));
  const newMap = new Map(newRows.map((r) => [String(r.sku).trim().toUpperCase(), r]));

  const changes = [];
  const counts = { ADDED: 0, REMOVED: 0, PRICE_UP: 0, PRICE_DOWN: 0, STOCK_OUT: 0, RESTOCKED: 0, STOCK_CHANGED: 0 };

  for (const [sku, curr] of newMap) {
    if (!oldMap.has(sku)) {
      counts.ADDED += 1;
      changes.push({ sku, change: 'ADDED', old_price: null, new_price: curr.price, price_diff_pct: null, old_stock: null, new_stock: curr.stock });
      continue;
    }

    const prev = oldMap.get(sku);
    if (curr.price !== prev.price) {
      const diffPct = prev.price > 0 ? r2(((curr.price - prev.price) / prev.price) * 100) : null;
      const type = curr.price > prev.price ? 'PRICE_UP' : 'PRICE_DOWN';
      counts[type] += 1;
      changes.push({ sku, change: type, old_price: prev.price, new_price: curr.price, price_diff_pct: diffPct, old_stock: prev.stock, new_stock: curr.stock });
    }
    if (curr.stock !== prev.stock) {
      let stockType = 'STOCK_CHANGED';
      if (prev.stock > 0 && curr.stock === 0) stockType = 'STOCK_OUT';
      else if (prev.stock === 0 && curr.stock > 0) stockType = 'RESTOCKED';
      counts[stockType] += 1;
      changes.push({ sku, change: stockType, old_price: prev.price, new_price: curr.price, price_diff_pct: 0, old_stock: prev.stock, new_stock: curr.stock });
    }
  }

  for (const [sku, prev] of oldMap) {
    if (!newMap.has(sku)) {
      counts.REMOVED += 1;
      changes.push({ sku, change: 'REMOVED', old_price: prev.price, new_price: null, price_diff_pct: null, old_stock: prev.stock, new_stock: null });
    }
  }

  const csvCols = ['sku', 'change', 'old_price', 'new_price', 'price_diff_pct', 'old_stock', 'new_stock'];
  const csv = '\uFEFF' + [
    csvCols.join(';'),
    ...changes.map((c) => csvCols.map((k) => c[k] ?? '').join(';')),
  ].join('\r\n');

  return { counts, changes, csv };
}
