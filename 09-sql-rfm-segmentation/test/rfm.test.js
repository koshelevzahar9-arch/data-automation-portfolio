import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runRfm } from '../src/run.js';

describe('SQL RFM Segmentation', () => {
  const rows = runRfm();

  it('classifies C-01 as Champion with highest monetary value', () => {
    const c1 = rows.find((r) => r.customer_id === 'C-01');
    assert.ok(c1);
    assert.equal(c1.rfm_code, '333');
    assert.equal(c1.segment, 'Champion');
    assert.equal(c1.monetary_rub, 47000);
  });

  it('flags high-value dormant customer C-04 as At Risk and C-07 as New Customer', () => {
    assert.equal(rows.find((r) => r.customer_id === 'C-04').segment, 'At Risk');
    assert.equal(rows.find((r) => r.customer_id === 'C-07').segment, 'New Customer');
    assert.equal(rows.length, 9);
  });
});
