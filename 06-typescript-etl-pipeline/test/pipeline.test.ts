import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEvent, runEtlPipeline } from '../src/pipeline.ts';

describe('TypeScript ETL Pipeline', () => {
  it('normalizes currency conversion, SKU formatting, and Russian price strings', () => {
    const res = normalizeEvent({
      eventId: 'O-10',
      channel: 'OZON',
      sku: '  desk lamp ',
      amount: '100,50',
      currency: 'USD',
      occurredAt: '2026-12-20',
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.value.dedupKey, 'ozon:O-10');
      assert.equal(res.value.sku, 'DESK-LAMP');
      assert.equal(res.value.amountRub, 9547.5);
    }
  });

  it('deduplicates repeated keys and reports validation codes accurately', () => {
    const report = runEtlPipeline([
      { eventId: '1', channel: 'wb', sku: 'a', amount: 1000, currency: 'RUB', occurredAt: '2026-12-18' },
      { eventId: '1', channel: 'WB', sku: 'a', amount: 1000, currency: 'RUB', occurredAt: '2026-12-18' },
      { eventId: '2', channel: 'ym', sku: 'b', amount: 20, currency: 'EUR', occurredAt: '2026-12-19' },
      { eventId: '3', channel: 'bad', sku: '', amount: 'nope', currency: 'ZZZ', occurredAt: '2026' },
    ]);

    assert.equal(report.received, 4);
    assert.equal(report.accepted, 2);
    assert.equal(report.duplicatesSkipped, 1);
    assert.equal(report.rejected, 1);
    assert.equal(report.totalRevenueRub, 3060);
    assert.deepEqual(report.issues[0].codes, [
      'INVALID_CHANNEL',
      'MISSING_SKU',
      'INVALID_AMOUNT',
      'UNSUPPORTED_CURRENCY',
      'INVALID_DATE',
    ]);
  });
});
