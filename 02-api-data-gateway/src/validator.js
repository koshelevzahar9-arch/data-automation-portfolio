const ALLOWED_SOURCES = new Set(['1c', 'wb', 'ozon', 'manual']);
const ALLOWED_STATUSES = new Set(['new', 'paid', 'shipped', 'delivered', 'cancelled']);

function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[\u00A0\s]/g, '').replace(',', '.').replace(/₽/g, '');
    if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function validateAndNormalizeOrder(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['ORDER_MUST_BE_OBJECT'] };
  }

  const errors = [];
  const externalId = String(raw.external_id ?? raw.order_id ?? '').trim();
  if (!externalId) errors.push('MISSING_EXTERNAL_ID');

  const source = String(raw.source ?? '').trim().toLowerCase();
  if (!ALLOWED_SOURCES.has(source)) errors.push('INVALID_SOURCE');

  const sku = String(raw.sku ?? '').trim().replace(/\s+/g, '-').toUpperCase();
  if (!sku) errors.push('MISSING_SKU');

  const qty = toNumber(raw.qty);
  if (qty === null || !Number.isInteger(qty) || qty <= 0) errors.push('INVALID_QTY');

  const unitPrice = toNumber(raw.unit_price);
  if (unitPrice === null || unitPrice <= 0) errors.push('INVALID_UNIT_PRICE');

  const unitCost = raw.unit_cost === undefined ? 0 : toNumber(raw.unit_cost);
  if (unitCost === null || unitCost < 0) errors.push('INVALID_UNIT_COST');

  const feeRub = raw.marketplace_fee_rub === undefined ? 0 : toNumber(raw.marketplace_fee_rub);
  if (feeRub === null || feeRub < 0) errors.push('INVALID_MARKETPLACE_FEE');

  const status = String(raw.status ?? 'new').trim().toLowerCase();
  if (!ALLOWED_STATUSES.has(status)) errors.push('INVALID_STATUS');

  const orderDate = String(raw.order_date ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(orderDate)) errors.push('INVALID_ORDER_DATE');

  if (errors.length > 0) {
    return { ok: false, errors, external_id: externalId || null };
  }

  const revenueRub = round2(qty * unitPrice);
  const costRub = round2(qty * unitCost);
  const marginRub = round2(revenueRub - costRub - feeRub);
  const idempotencyKey = `${source}:${externalId}`;

  return {
    ok: true,
    order: {
      idempotency_key: idempotencyKey,
      external_id: externalId,
      source,
      sku,
      qty,
      unit_price: round2(unitPrice),
      unit_cost: round2(unitCost),
      marketplace_fee_rub: round2(feeRub),
      revenue_rub: revenueRub,
      cost_rub: costRub,
      margin_rub: marginRub,
      status,
      order_date: orderDate,
      ingested_at: new Date().toISOString(),
    },
  };
}
