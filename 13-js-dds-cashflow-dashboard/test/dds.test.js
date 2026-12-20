import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeDdsReport } from '../src/dds.js';

describe('DDS Cashflow Calculator', () => {
  it('reconciles opening, inflow, outflow, and closing balances', () => {
    const report = computeDdsReport(
      [
        { date: '2026-11-01', account: 'Bank', type: 'in', category: 'Sales', amount_rub: 100000 },
        { date: '2026-11-05', account: 'Bank', type: 'out', category: 'Goods', amount_rub: 40000 },
        { date: '2026-12-02', account: 'Card', type: 'out', category: 'Ads', amount_rub: 15000.5 },
      ],
      25000
    );
    assert.equal(report.total_inflow_rub, 100000);
    assert.equal(report.total_outflow_rub, 55000.5);
    assert.equal(report.net_cash_flow_rub, 44999.5);
    assert.equal(report.closing_balance_rub, 69999.5);
    assert.equal(report.by_account.Bank, 60000);
    assert.equal(report.by_account.Card, -15000.5);
    assert.equal(report.checksum_verified, true);
  });
});
