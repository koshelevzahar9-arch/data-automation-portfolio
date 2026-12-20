import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { FinanceBotEngine } from './bot.js';

function sendJson(res, status, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body, 'utf8'),
  });
  res.end(body);
}

function readJson(req, maxBytes = 512 * 1024) {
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
        reject(Object.assign(new Error('Invalid JSON'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

export function createBotServer({
  engine = new FinanceBotEngine(),
  webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET || '',
} = {}) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      const path = url.pathname;

      if (req.method === 'GET' && path === '/health') {
        return sendJson(res, 200, { status: 'ok', entries: engine.entries.length });
      }

      if (req.method === 'POST' && path === '/webhook/telegram') {
        if (webhookSecret) {
          const got = req.headers['x-telegram-bot-api-secret-token'];
          if (got !== webhookSecret) {
            return sendJson(res, 401, { error: 'Unauthorized webhook secret' });
          }
        }
        const update = await readJson(req);
        const result = engine.handleUpdate(update);
        return sendJson(res, 200, result);
      }

      if (req.method === 'GET' && path === '/api/stats') {
        return sendJson(res, 200, engine.getStats());
      }

      if (req.method === 'GET' && path === '/api/export.csv') {
        const csv = engine.toExcelCsv();
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="finance_log.csv"',
          'Content-Length': Buffer.byteLength(csv, 'utf8'),
        });
        res.end(csv);
        return;
      }

      return sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      return sendJson(res, err?.statusCode || 500, {
        error: err?.message || 'Internal error',
      });
    }
  });

  return { server, engine };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3001);
  const { server } = createBotServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`telegram-sheets-bot listening at http://127.0.0.1:${port}`);
  });
}
