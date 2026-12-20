import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runAllAnalytics } from '../src/run_analytics.js';

describe('SQL Marketplace Analytics (SQLite via node:sqlite)', () => {
  const results = runAllAnalytics();

  it('computes 3 months of delivered revenue with MoM growth via LAG()', () => {
    const monthly = results[0].rows;
    assert.equal(monthly.length, 3);
    assert.equal(monthly[0].month, '2026-10');
    assert.equal(monthly[0].prev_month_revenue, null);
    assert.equal(monthly[0].delivered_revenue, 79200);
    assert.ok(monthly[1].delivered_revenue > monthly[0].delivered_revenue);
    assert.ok(monthly[2].mom_growth_pct > 0);
  });

  it('computes ABC classification summing to ~100% revenue share', () => {
    const abc = results[1].rows;
    assert.equal(abc.length, 6);
    assert.equal(abc[0].abc_class, 'A');
    assert.equal(abc[abc.length - 1].cumulative_pct, 100);
    const totalShare = abc.reduce((s, r) => s + r.share_pct, 0);
    assert.ok(Math.abs(totalShare - 100) < 0.1);
  });

  it('ranks all 3 sellers with accurate buyout rate and net profit', () => {
    const ranking = results[2].rows;
    assert.equal(ranking.length, 3);
    assert.equal(ranking[0].profit_rank, 1);
    assert.ok(ranking[0].net_profit >= ranking[1].net_profit);
    assert.ok(ranking[1].net_profit >= ranking[2].net_profit);
    for (const s of ranking) {
      assert.ok(s.buyout_pct > 0 && s.buyout_pct <= 100);
    }
  });
});
