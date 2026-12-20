import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateUnitEconomics, summarizePortfolio } from '../src/calculator.js';

describe('WB/Ozon Unit Economics Calculator', () => {
  it('calculates exact profit, logistics factoring buyout, break-even and max DRR', () => {
    const r = calculateUnitEconomics({
      sku: 'wb-1',
      marketplace: 'WB',
      product_name: 'Куртка',
      retail_price_rub: 2000,
      discount_pct: 0,
      purchase_cost_rub: 500,
      packaging_rub: 50,
      commission_pct: 20,
      logistics_forward_rub: 100,
      logistics_return_rub: 50,
      buyout_pct: 50,
      storage_rub: 25,
      drr_pct: 10,
      tax_pct: 6,
      monthly_orders: 100,
    });

    // Logistics per sold unit = (100 + 0.5*50) / 0.5 = 250
    assert.equal(r.logistics_per_sold_rub, 250);
    // Fixed costs = 500 + 50 + 250 + 25 = 825
    // Commission = 400, Ad = 200, Tax = 120 -> Total = 1545 -> Profit = 455
    assert.equal(r.net_profit_rub, 455);
    assert.equal(r.margin_pct, 22.75);
    assert.equal(r.roi_pct, 91);
    assert.equal(r.status, 'PROFIT');
    assert.equal(r.monthly_sales_units, 50);
    assert.equal(r.monthly_profit_rub, 22750);
    // Break-even check: at break_even_price, profit ~= 0
    assert.ok(r.break_even_price_rub > 0 && r.break_even_price_rub < 2000);
    // Max DRR = (2000 - 825 - 400 - 120) / 2000 = 32.75%
    assert.equal(r.max_drr_pct, 32.75);
  });

  it('flags LOSS SKUs when ad spend and returns wipe out margin', () => {
    const r = calculateUnitEconomics({
      sku: 'oz-bad',
      marketplace: 'Ozon',
      product_name: 'Убыточный товар',
      retail_price_rub: 1000,
      discount_pct: 10,
      purchase_cost_rub: 500,
      packaging_rub: 40,
      commission_pct: 20,
      logistics_forward_rub: 150,
      logistics_return_rub: 100,
      buyout_pct: 50,
      storage_rub: 30,
      drr_pct: 15,
      tax_pct: 6,
      monthly_orders: 20,
    });
    assert.ok(r.net_profit_rub < 0);
    assert.equal(r.status, 'LOSS');
  });

  it('rejects invalid buyout rate', () => {
    assert.throws(() =>
      calculateUnitEconomics({
        sku: 'bad',
        marketplace: 'WB',
        product_name: 'X',
        retail_price_rub: 100,
        purchase_cost_rub: 50,
        commission_pct: 10,
        logistics_forward_rub: 10,
        buyout_pct: 0,
      })
    );
  });

  it('aggregates portfolio summary correctly', () => {
    const s = summarizePortfolio([
      { monthly_revenue_rub: 10000, monthly_profit_rub: 2000, monthly_sales_units: 10, status: 'PROFIT' },
      { monthly_revenue_rub: 5000, monthly_profit_rub: -500, monthly_sales_units: 5, status: 'LOSS' },
    ]);
    assert.equal(s.sku_count, 2);
    assert.equal(s.total_monthly_revenue_rub, 15000);
    assert.equal(s.total_monthly_profit_rub, 1500);
    assert.equal(s.blended_margin_pct, 10);
    assert.equal(s.status_counts.PROFIT, 1);
    assert.equal(s.status_counts.LOSS, 1);
  });
});
