import { createBotServer } from './server.js';

const { server } = createBotServer({ webhookSecret: 'demo-secret' });
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

const updates = [
  { update_id: 101, message: { chat: { id: 1 }, from: { username: 'Suharik237' }, text: '/start' } },
  { update_id: 102, message: { chat: { id: 1 }, from: { username: 'Suharik237' }, text: '/add +25000 фриланс Автоматизация прайса Excel' } },
  { update_id: 103, message: { chat: { id: 1 }, from: { username: 'Suharik237' }, text: '/add расход 1500,50 софт Подписка на сервис' } },
  { update_id: 104, message: { chat: { id: 1 }, from: { username: 'Suharik237' }, text: '/stats' } },
];

try {
  for (const upd of updates) {
    const res = await fetch(`${base}/webhook/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Bot-Api-Secret-Token': 'demo-secret',
      },
      body: JSON.stringify(upd),
    }).then((r) => r.json());
    console.log(`Update #${upd.update_id} ->`, res.reply);
  }
} finally {
  await new Promise((resolve) => server.close(resolve));
}
