import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FinanceBotEngine, parseAddCommand, parseAmount } from '../src/bot.js';
import { createBotServer } from '../src/server.js';

describe('Telegram Sheets Bot Engine & Webhook', () => {
  it('parses Russian comma decimal amounts and rejects invalid ones', () => {
    assert.equal(parseAmount('1 500,50 ₽'), 1500.5);
    assert.equal(parseAmount('25000'), 25000);
    assert.equal(parseAmount('abc'), null);
    assert.equal(parseAmount('0'), null);
  });

  it('parses /add shortcuts and full Russian syntax', () => {
    const plus = parseAddCommand('+15000 фриланс Telegram-бот');
    assert.equal(plus.ok, true);
    assert.equal(plus.entry.type, 'income');
    assert.equal(plus.entry.amount_rub, 15000);
    assert.equal(plus.entry.category, 'фриланс');
    assert.equal(plus.entry.note, 'Telegram-бот');

    const exp = parseAddCommand('расход 450,50 реклама Пост');
    assert.equal(exp.ok, true);
    assert.equal(exp.entry.type, 'expense');
    assert.equal(exp.entry.amount_rub, 450.5);
  });

  it('deduplicates repeated update_id and maintains accurate checksum', () => {
    const engine = new FinanceBotEngine();
    const u1 = { update_id: 1, message: { chat: { id: 42 }, from: { username: 'z' }, text: '/add +10000 проект А' } };
    const u2 = { update_id: 2, message: { chat: { id: 42 }, from: { username: 'z' }, text: '/add расход 2500,25 хостинг' } };

    engine.handleUpdate(u1);
    const dup = engine.handleUpdate(u1);
    assert.equal(dup.duplicate, true);
    engine.handleUpdate(u2);

    const stats = engine.getStats();
    assert.equal(stats.count, 2);
    assert.equal(stats.total_income_rub, 10000);
    assert.equal(stats.total_expense_rub, 2500.25);
    assert.equal(stats.net_balance_rub, 7499.75);
    assert.equal(stats.checksum_verified, true);
  });

  describe('HTTP Webhook Server', () => {
    let server;
    let base;

    beforeEach(async () => {
      const created = createBotServer({ webhookSecret: 'secret-123' });
      server = created.server;
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      base = `http://127.0.0.1:${server.address().port}`;
    });

    afterEach(async () => {
      await new Promise((resolve) => server.close(resolve));
    });

    it('rejects requests with missing/wrong Telegram webhook secret', async () => {
      const res = await fetch(`${base}/webhook/telegram`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ update_id: 1, message: { chat: { id: 1 }, text: '/start' } }),
      });
      assert.equal(res.status, 401);
    });

    it('accepts authenticated updates and exports UTF-8 BOM CSV', async () => {
      await fetch(`${base}/webhook/telegram`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Bot-Api-Secret-Token': 'secret-123',
        },
        body: JSON.stringify({
          update_id: 10,
          message: { chat: { id: 1 }, from: { username: 'Suharik237' }, text: '/add +8000 таблицы Сверка WB' },
        }),
      });

      const stats = await fetch(`${base}/api/stats`).then((r) => r.json());
      assert.equal(stats.net_balance_rub, 8000);

      const csv = await fetch(`${base}/api/export.csv`).then((r) => r.text());
      assert.ok(csv.includes(';income;8000;таблицы;Сверка WB'));
    });
  });
});
