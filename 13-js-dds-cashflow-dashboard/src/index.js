import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeDdsReport } from './dds.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, '..', 'output');
mkdirSync(outDir, { recursive: true });

const sampleEntries = [
  { date: '2026-10-05', account: 'Расчётный счёт', type: 'in', category: 'Выручка WB', amount_rub: 185000 },
  { date: '2026-10-12', account: 'Расчётный счёт', type: 'out', category: 'Закупка товара', amount_rub: 92000 },
  { date: '2026-10-18', account: 'Карта бизнеса', type: 'out', category: 'Реклама', amount_rub: 28000 },
  { date: '2026-11-04', account: 'Расчётный счёт', type: 'in', category: 'Выручка Ozon', amount_rub: 142000 },
  { date: '2026-11-11', account: 'Расчётный счёт', type: 'in', category: 'Выручка WB', amount_rub: 210000 },
  { date: '2026-11-17', account: 'Расчётный счёт', type: 'out', category: 'Закупка товара', amount_rub: 118000 },
  { date: '2026-11-22', account: 'Карта бизнеса', type: 'out', category: 'Фулфилмент', amount_rub: 34500 },
  { date: '2026-12-03', account: 'Расчётный счёт', type: 'in', category: 'Выручка WB', amount_rub: 264000 },
  { date: '2026-12-10', account: 'Карта бизнеса', type: 'out', category: 'Реклама', amount_rub: 41000 },
  { date: '2026-12-15', account: 'Расчётный счёт', type: 'out', category: 'Налоги', amount_rub: 24200 },
];

const report = computeDdsReport(sampleEntries, 50000);
writeFileSync(join(outDir, 'dds_summary.json'), JSON.stringify(report, null, 2), 'utf8');

const months = Object.entries(report.by_month);
const maxBar = Math.max(1, ...months.flatMap(([, m]) => [m.inflow, m.outflow]));
const fmt = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';

const monthHtml = months.map(([m, d]) => `
  <div style="margin-bottom:14px">
    <div style="font-weight:700;margin-bottom:4px">${m} (Чистый поток: ${fmt(d.net)})</div>
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px"><span style="width:70px;font-size:12px">Приход</span><div style="height:12px;border-radius:6px;background:#16a34a;width:${Math.round(d.inflow / maxBar * 70)}%"></div><span style="font-size:12px">${fmt(d.inflow)}</span></div>
    <div style="display:flex;align-items:center;gap:8px"><span style="width:70px;font-size:12px">Расход</span><div style="height:12px;border-radius:6px;background:#dc2626;width:${Math.round(d.outflow / maxBar * 70)}%"></div><span style="font-size:12px">${fmt(d.outflow)}</span></div>
  </div>`).join('');

const html = `<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>ДДС — Движение денежных средств</title></head>
<body style="font-family:'Segoe UI',sans-serif;background:#f1f5f9;padding:26px;color:#0f172a">
<div style="max-width:900px;margin:0 auto">
  <h1>Управленческий отчёт ДДС (Cash Flow)</h1>
  <p style="color:#64748b;margin-bottom:18px">Сверка остатков: ${report.checksum_verified ? 'OK ✓' : 'ОШИБКА ✗'} · Захар Кошелев (@Suharik237)</p>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px">
    <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid #e2e8f0"><div style="font-size:11px;color:#64748b">НАЧАЛЬНЫЙ ОСТАТОК</div><div style="font-size:20px;font-weight:700">${fmt(report.opening_balance_rub)}</div></div>
    <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid #e2e8f0"><div style="font-size:11px;color:#64748b">ПОСТУПЛЕНИЯ</div><div style="font-size:20px;font-weight:700;color:#16a34a">${fmt(report.total_inflow_rub)}</div></div>
    <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid #e2e8f0"><div style="font-size:11px;color:#64748b">ВЫБЫТИЯ</div><div style="font-size:20px;font-weight:700;color:#dc2626">${fmt(report.total_outflow_rub)}</div></div>
    <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid #e2e8f0"><div style="font-size:11px;color:#64748b">КОНЕЧНЫЙ ОСТАТОК</div><div style="font-size:20px;font-weight:700">${fmt(report.closing_balance_rub)}</div></div>
  </div>
  <div style="background:#fff;padding:18px;border-radius:8px;border:1px solid #e2e8f0">
    <h2 style="font-size:15px;margin-bottom:12px">Динамика по месяцам</h2>
    ${monthHtml}
  </div>
</div></body></html>`;

writeFileSync(join(outDir, 'dds_dashboard.html'), html, 'utf8');
console.log('DDS generated:', report.closing_balance_rub, 'RUB | checksum:', report.checksum_verified);
