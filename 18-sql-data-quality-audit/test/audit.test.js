import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runDataQualityAudit } from '../src/audit.js';

describe('SQL Data Quality Audit Suite', () => {
  it('catches all 5 seeded data quality issues accurately', () => {
    const rows = runDataQualityAudit();
    const map = Object.fromEntries(rows.map((r) => [r.check_name, r.issue_count]));
    assert.deepEqual(map, {
      DUPLICATE_ORDER_ID: 1,
      NULL_CRITICAL_FIELD: 1,
      ORPHANED_SKU_REF: 1,
      NEGATIVE_QTY_OR_AMOUNT: 1,
      FUTURE_ORDER_DATE: 1,
    });
  });
});
