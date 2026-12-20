import { createGatewayServer } from './server.js';

const { server } = createGatewayServer();

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

const sampleBatch = [
  {
    source: 'wb',
    external_id: 'WB-9001',
    sku: '  mug-450 ',
    qty: 2,
    unit_price: '1 290,50 ₽',
    unit_cost: 520,
    marketplace_fee_rub: 380,
    status: 'delivered',
    order_date: '2026-12-18',
  },
  {
    source: 'ozon',
    external_id: 'OZ-7710',
    sku: 'lamp-led',
    qty: 1,
    unit_price: 2490,
    unit_cost: 1100,
    marketplace_fee_rub: 410,
    status: 'paid',
    order_date: '2026-12-19',
  },
  {
    source: '1c',
    external_id: '1C-442',
    sku: 'plaid-150',
    qty: 3,
    unit_price: 2400,
    unit_cost: 1200,
    marketplace_fee_rub: 0,
    status: 'shipped',
    order_date: '2026-12-19',
  },
  {
    source: 'wb',
    external_id: 'WB-9002',
    sku: 'bad-order',
    qty: -1,
    unit_price: 'abc',
    status: 'new',
    order_date: '2026-12-20',
  },
];

try {
  const firstIngest = await fetch(`${baseUrl}/api/v1/orders/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orders: sampleBatch }),
  }).then((r) => r.json());

  // Re-sending same batch verifies idempotency
  const replayIngest = await fetch(`${baseUrl}/api/v1/orders/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orders: sampleBatch }),
  }).then((r) => r.json());

  const summary = await fetch(`${baseUrl}/api/v1/reports/summary`).then((r) => r.json());

  console.log('First ingest:', firstIngest);
  console.log('Replay ingest (idempotency check):', replayIngest);
  console.log('Summary report:', summary);
} finally {
  await new Promise((resolve) => server.close(resolve));
}
