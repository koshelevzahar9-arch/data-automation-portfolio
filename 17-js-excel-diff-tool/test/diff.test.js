import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { diffCatalogSnapshots } from '../src/diff.js';

describe('Excel/CSV Snapshot Diff Tool', () => {
  it('detects added, removed, price hikes/drops, stock-outs, and restocks', () => {
    const yesterday = [
      { sku: 'wb-1', price: 1000, stock: 5 },
      { sku: 'wb-2', price: 500, stock: 0 },
      { sku: 'wb-3', price: 800, stock: 10 },
    ];
    const today = [
      { sku: 'WB-1', price: 1200, stock: 0 },
      { sku: 'WB-2', price: 450, stock: 12 },
      { sku: 'WB-4', price: 300, stock: 7 },
    ];

    const diff = diffCatalogSnapshots(yesterday, today);
    assert.equal(diff.counts.ADDED, 1);
    assert.equal(diff.counts.REMOVED, 1);
    assert.equal(diff.counts.PRICE_UP, 1);
    assert.equal(diff.counts.PRICE_DOWN, 1);
    assert.equal(diff.counts.STOCK_OUT, 1);
    assert.equal(diff.counts.RESTOCKED, 1);
    assert.equal(diff.csv.charCodeAt(0), 0xfeff);
    assert.ok(diff.changes.find((c) => c.sku === 'WB-1' && c.change === 'PRICE_UP').price_diff_pct === 20);
  });
});
