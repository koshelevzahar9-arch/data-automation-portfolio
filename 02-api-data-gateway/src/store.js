import { validateAndNormalizeOrder } from './validator.js';

function round2(n) {
  return Math.round(n * 100) / 100;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export class OrderStore {
  constructor() {
    this.ordersByKey = new Map();
  }

  ingestBatch(items) {
    if (!Array.isArray(items)) {
      throw new Error('Payload must be an array of orders');
    }
    const result = {
      received: items.length,
      accepted: 0,
      duplicates_skipped: 0,
      rejected: 0,
      errors: [],
    };

    items.forEach((raw, index) => {
      const check = validateAndNormalizeOrder(raw);
      if (!check.ok) {
        result.rejected += 1;
        result.errors.push({
          index,
          external_id: check.external_id,
          errors: check.errors,
        });
        return;
      }

      if (this.ordersByKey.has(check.order.idempotency_key)) {
        result.duplicates_skipped += 1;
        return;
      }

      this.ordersByKey.set(check.order.idempotency_key, check.order);
      result.accepted += 1;
    });

    return result;
  }

  list({ source, status } = {}) {
    let items = Array.from(this.ordersByKey.values());
    if (source) {
      const s = String(source).trim().toLowerCase();
      items = items.filter((o) => o.source === s);
    }
    if (status) {
      const st = String(status).trim().toLowerCase();
      items = items.filter((o) => o.status === st);
    }
    return items.sort((a, b) => a.idempotency_key.localeCompare(b.idempotency_key));
  }

  summary() {
    const orders = this.list();
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const bySource = {};
    let totalRevenue = 0;
    let totalCost = 0;
    let totalFees = 0;
    let totalMargin = 0;
    let totalUnits = 0;

    for (const o of activeOrders) {
      totalRevenue += o.revenue_rub;
      totalCost += o.cost_rub;
      totalFees += o.marketplace_fee_rub;
      totalMargin += o.margin_rub;
      totalUnits += o.qty;

      if (!bySource[o.source]) {
        bySource[o.source] = {
          orders: 0,
          units: 0,
          revenue_rub: 0,
          cost_rub: 0,
          fees_rub: 0,
          margin_rub: 0,
        };
      }
      const bucket = bySource[o.source];
      bucket.orders += 1;
      bucket.units += o.qty;
      bucket.revenue_rub = round2(bucket.revenue_rub + o.revenue_rub);
      bucket.cost_rub = round2(bucket.cost_rub + o.cost_rub);
      bucket.fees_rub = round2(bucket.fees_rub + o.marketplace_fee_rub);
      bucket.margin_rub = round2(bucket.margin_rub + o.margin_rub);
    }

    const rRev = round2(totalRevenue);
    const rCost = round2(totalCost);
    const rFees = round2(totalFees);
    const rMargin = round2(totalMargin);

    return {
      total_orders_stored: orders.length,
      active_orders_count: activeOrders.length,
      cancelled_orders_count: orders.length - activeOrders.length,
      total_units: totalUnits,
      total_revenue_rub: rRev,
      total_cost_rub: rCost,
      total_fees_rub: rFees,
      total_margin_rub: rMargin,
      margin_pct: rRev > 0 ? round2((rMargin / rRev) * 100) : 0,
      checksum_verified: Math.abs(rRev - rCost - rFees - rMargin) < 0.01,
      by_source: bySource,
    };
  }

  toExcelCsv(filters = {}) {
    const columns = [
      'idempotency_key',
      'source',
      'external_id',
      'sku',
      'qty',
      'unit_price',
      'unit_cost',
      'marketplace_fee_rub',
      'revenue_rub',
      'cost_rub',
      'margin_rub',
      'status',
      'order_date',
    ];
    const rows = this.list(filters);
    const header = columns.map(escapeCsvCell).join(';');
    const body = rows.map((row) => columns.map((c) => escapeCsvCell(row[c])).join(';'));
    return '\uFEFF' + [header, ...body].join('\r\n');
  }
}
