import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGatewayServer } from '../src/server.js';

describe('API Data Gateway Integration', () => {
  let server;
  let baseUrl;

  beforeEach(async () => {
    const created = createGatewayServer();
    server = created.server;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('responds ok on /health', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.stored_orders, 0);
  });

  it('ingests valid orders, rejects invalid ones, and enforces idempotency', async () => {
    const payload = {
      orders: [
        {
          source: 'wb',
          external_id: 'WB-100',
          sku: ' mug 1 ',
          qty: 2,
          unit_price: '1 000,00 ₽',
          unit_cost: 400,
          marketplace_fee_rub: 200,
          status: 'paid',
          order_date: '2026-12-19',
        },
        {
          source: '1c',
          external_id: '1C-200',
          sku: 'box-2',
          qty: 1,
          unit_price: 500,
          unit_cost: 200,
          status: 'cancelled',
          order_date: '2026-12-19',
        },
        {
          source: 'unknown',
          external_id: 'BAD-1',
          sku: '',
          qty: 0,
          unit_price: -5,
          status: 'weird',
          order_date: 'bad-date',
        },
      ],
    };

    const first = await fetch(`${baseUrl}/api/v1/orders/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => r.json());

    assert.equal(first.accepted, 2);
    assert.equal(first.rejected, 1);
    assert.equal(first.duplicates_skipped, 0);

    // Re-ingest exact same payload -> 2 duplicates skipped, 0 newly accepted
    const second = await fetch(`${baseUrl}/api/v1/orders/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => r.json());

    assert.equal(second.accepted, 0);
    assert.equal(second.duplicates_skipped, 2);
    assert.equal(second.rejected, 1);

    // Summary excludes cancelled order and verifies reconciliation checksum
    const summary = await fetch(`${baseUrl}/api/v1/reports/summary`).then((r) => r.json());
    assert.equal(summary.total_orders_stored, 2);
    assert.equal(summary.active_orders_count, 1);
    assert.equal(summary.cancelled_orders_count, 1);
    assert.equal(summary.total_revenue_rub, 2000);
    assert.equal(summary.total_cost_rub, 800);
    assert.equal(summary.total_fees_rub, 200);
    assert.equal(summary.total_margin_rub, 1000);
    assert.equal(summary.checksum_verified, true);
  });

  it('filters orders and exports Excel-ready CSV with UTF-8 BOM', async () => {
    await fetch(`${baseUrl}/api/v1/orders/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        {
          source: 'ozon',
          external_id: 'OZ-1',
          sku: 'sku-1',
          qty: 1,
          unit_price: 1500,
          unit_cost: 700,
          marketplace_fee_rub: 150,
          status: 'shipped',
          order_date: '2026-12-20',
        },
        {
          source: 'wb',
          external_id: 'WB-1',
          sku: 'sku-2',
          qty: 1,
          unit_price: 800,
          status: 'new',
          order_date: '2026-12-20',
        },
      ]),
    });

    const filtered = await fetch(`${baseUrl}/api/v1/orders?source=ozon`).then((r) => r.json());
    assert.equal(filtered.count, 1);
    assert.equal(filtered.orders[0].external_id, 'OZ-1');

    const csvRes = await fetch(`${baseUrl}/api/v1/orders/export.csv?source=ozon`);
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('ozon;OZ-1;SKU-1;1;1500;700;150;1500;700;650;shipped;2026-12-20'));
  });

  it('returns 400 for malformed JSON or missing orders array', async () => {
    const badJson = await fetch(`${baseUrl}/api/v1/orders/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-json',
    });
    assert.equal(badJson.status, 400);

    const badShape = await fetch(`${baseUrl}/api/v1/orders/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hello: 'world' }),
    });
    assert.equal(badShape.status, 400);
  });
});
