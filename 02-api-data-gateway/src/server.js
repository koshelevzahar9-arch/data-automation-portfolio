import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { OrderStore } from './store.js';

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body, 'utf8'),
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

export function createGatewayServer(store = new OrderStore()) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      const path = url.pathname;

      if (req.method === 'GET' && path === '/health') {
        return sendJson(res, 200, {
          status: 'ok',
          service: 'api-data-gateway',
          stored_orders: store.ordersByKey.size,
        });
      }

      if (req.method === 'POST' && path === '/api/v1/orders/ingest') {
        const body = await readJsonBody(req);
        const orders = Array.isArray(body) ? body : body.orders;
        if (!Array.isArray(orders)) {
          return sendJson(res, 400, {
            error: 'Expected JSON array or { "orders": [...] }',
          });
        }
        const report = store.ingestBatch(orders);
        return sendJson(res, 200, report);
      }

      if (req.method === 'GET' && path === '/api/v1/orders') {
        const items = store.list({
          source: url.searchParams.get('source') || undefined,
          status: url.searchParams.get('status') || undefined,
        });
        return sendJson(res, 200, { count: items.length, orders: items });
      }

      if (req.method === 'GET' && path === '/api/v1/reports/summary') {
        return sendJson(res, 200, store.summary());
      }

      if (req.method === 'GET' && path === '/api/v1/orders/export.csv') {
        const csv = store.toExcelCsv({
          source: url.searchParams.get('source') || undefined,
          status: url.searchParams.get('status') || undefined,
        });
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="orders_export.csv"',
          'Content-Length': Buffer.byteLength(csv, 'utf8'),
        });
        res.end(csv);
        return;
      }

      return sendJson(res, 404, { error: 'Not found', path });
    } catch (err) {
      const code = err?.statusCode || 500;
      return sendJson(res, code, { error: err?.message || 'Internal server error' });
    }
  });

  return { server, store };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  const { server } = createGatewayServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`api-data-gateway listening at http://127.0.0.1:${port}`);
  });
}
