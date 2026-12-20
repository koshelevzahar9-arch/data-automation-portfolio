import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateUnitEconomics, summarizePortfolio } from './calculator.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const inputFile = process.argv[2] || join(rootDir, 'sample_data', 'skus.csv');
const outDir = process.argv[3] || join(rootDir, 'output');

mkdirSync(outDir, { recursive: true });

function parseSemicolonCsv(text) {
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const lines = clean.replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim().length > 0);
  const headers = lines[0].split(';').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const vals = line.split(';');
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] !== undefined ? vals[i].trim() : '';
    });
    return obj;
  });
}

function escapeCsvCell(v) {
  const s = String(v ?? '');
  return s.includes(';') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
}

const rawRows = parseSemicolonCsv(readFileSync(inputFile, 'utf8'));
const results = rawRows.map(calculateUnitEconomics);
const summary = summarizePortfolio(results);

const csvColumns = [
  'sku',
  'marketplace',
  'product_name',
  'status',
  'effective_price_rub',
  'purchase_cost_rub',
  'logistics_per_sold_rub',
  'commission_rub',
  'ad_cost_rub',
  'tax_rub',
  'net_profit_rub',
  'margin_pct',
  'roi_pct',
  'break_even_price_rub',
  'max_drr_pct',
  'monthly_sales_units',
  'monthly_revenue_rub',
  'monthly_profit_rub',
];

const csvOut =
  '\uFEFF' +
  [
    csvColumns.join(';'),
    ...results.map((r) => csvColumns.map((c) => escapeCsvCell(r[c])).join(';')),
  ].join('\r\n');

writeFileSync(join(outDir, 'unit_economics.csv'), csvOut, 'utf8');
writeFileSync(
  join(outDir, 'unit_economics_summary.json'),
  JSON.stringify({ summary, items: results.map(({ _params, ...rest }) => rest) }, null, 2),
  'utf8'
);

const embeddedData = JSON.stringify(results);
const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Юнит-экономика WB / Ozon — Интерактивный калькулятор</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: "Segoe UI", system-ui, sans-serif; background: #f1f5f9; color: #0f172a; padding: 26px; line-height: 1.45; }
  .wrap { max-width: 1220px; margin: 0 auto; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .sub { color: #64748b; font-size: 13px; margin-bottom: 18px; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 12px; margin-bottom: 18px; }
  .kpi { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; }
  .kpi .lbl { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
  .kpi .val { font-size: 21px; font-weight: 700; margin-top: 4px; }
  .controls { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin-bottom: 16px; display: flex; flex-wrap: wrap; gap: 22px; align-items: center; }
  .ctrl label { display: block; font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 4px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 18px; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 12.8px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 9px; text-align: left; }
  th { background: #f8fafc; font-weight: 600; color: #334155; white-space: nowrap; }
  td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 11px; font-weight: 700; }
  .PROFIT { background: #dcfce7; color: #166534; }
  .WARNING { background: #fef3c7; color: #92400e; }
  .LOSS { background: #fee2e2; color: #991b1b; }
  select, button { padding: 6px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; background: #fff; cursor: pointer; }
  button:hover { background: #f8fafc; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Калькулятор юнит-экономики WB / Ozon</h1>
  <div class="sub">Интерактивный симулятор цены и ДРР с учётом выкупа, логистики, комиссии, хранения и налога · Захар Кошелев (@Suharik237)</div>

  <div class="kpis" id="kpis"></div>

  <div class="controls">
    <div class="ctrl">
      <label>Площадка</label>
      <select id="mpFilter">
        <option value="ALL">Все площадки</option>
        <option value="WB">Wildberries</option>
        <option value="Ozon">Ozon</option>
      </select>
    </div>
    <div class="ctrl">
      <label>Симулятор цены: <span id="priceLabel">0%</span></label>
      <input id="priceShift" type="range" min="-20" max="25" value="0" />
    </div>
    <div class="ctrl">
      <label>Сдвиг ДРР (реклама): <span id="drrLabel">0 п.п.</span></label>
      <input id="drrShift" type="range" min="-10" max="15" value="0" />
    </div>
    <button id="resetBtn">Сбросить</button>
  </div>

  <div class="card">
    <table>
      <thead>
        <tr>
          <th>SKU</th><th>МП</th><th>Товар</th><th>Статус</th>
          <th>Цена</th><th>Себест.</th><th>Лог. с выкупом</th><th>Комиссия</th>
          <th>Реклама</th><th>Прибыль/шт</th><th>Маржа</th><th>ROI</th><th>Точка безуб.</th><th>Макс. ДРР</th><th>Прибыль/мес</th>
        </tr>
      </thead>
      <tbody id="tbody"></tbody>
    </table>
  </div>
</div>
<script>
  const RAW = ${embeddedData};
  const fmt = (n) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n) + ' ₽';
  const r2 = (n) => Math.round(n * 100) / 100;

  function recompute(item, priceShiftPct, drrShiftPp) {
    const p = item._params;
    const price = r2(item.effective_price_rub * (1 + priceShiftPct / 100));
    const drr = Math.max(0, p.drr_pct + drrShiftPp);
    const comm = r2(price * p.commission_pct / 100);
    const ad = r2(price * drr / 100);
    const tax = r2(price * p.tax_pct / 100);
    const profit = r2(price - p.fixed_costs_rub - comm - ad - tax);
    const margin = price > 0 ? r2(profit / price * 100) : 0;
    const roi = item.purchase_cost_rub > 0 ? r2(profit / item.purchase_cost_rub * 100) : 0;
    const varPct = (p.commission_pct + drr + p.tax_pct) / 100;
    const bep = varPct < 1 ? r2(p.fixed_costs_rub / (1 - varPct)) : null;
    const maxDrr = price > 0 ? r2((price - p.fixed_costs_rub - comm - tax) / price * 100) : 0;
    const mRev = r2(item.monthly_sales_units * price);
    const mProfit = r2(item.monthly_sales_units * profit);
    const status = margin >= 15 ? 'PROFIT' : (margin >= 0 ? 'WARNING' : 'LOSS');
    return { ...item, price, comm, ad, profit, margin, roi, bep, maxDrr, mRev, mProfit, status };
  }

  function render() {
    const mp = document.getElementById('mpFilter').value;
    const pShift = Number(document.getElementById('priceShift').value);
    const dShift = Number(document.getElementById('drrShift').value);
    document.getElementById('priceLabel').textContent = (pShift >= 0 ? '+' : '') + pShift + '%';
    document.getElementById('drrLabel').textContent = (dShift >= 0 ? '+' : '') + dShift + ' п.п.';

    const rows = RAW
      .filter((r) => mp === 'ALL' || r.marketplace === mp)
      .map((r) => recompute(r, pShift, dShift));

    const totRev = rows.reduce((s, r) => s + r.mRev, 0);
    const totProf = rows.reduce((s, r) => s + r.mProfit, 0);
    const blended = totRev > 0 ? r2(totProf / totRev * 100) : 0;
    const profCount = rows.filter((r) => r.status === 'PROFIT').length;
    const lossCount = rows.filter((r) => r.status === 'LOSS').length;

    document.getElementById('kpis').innerHTML = [
      ['SKU в выборке', rows.length],
      ['Выручка / мес', fmt(totRev)],
      ['Чистая прибыль / мес', fmt(totProf)],
      ['Средняя маржа', blended + '%'],
      ['Прибыльные / Убыточные', profCount + ' / ' + lossCount],
    ].map(([l, v]) => '<div class="kpi"><div class="lbl">' + l + '</div><div class="val">' + v + '</div></div>').join('');

    document.getElementById('tbody').innerHTML = rows.map((r) => (
      '<tr>' +
      '<td><strong>' + r.sku + '</strong></td>' +
      '<td>' + r.marketplace + '</td>' +
      '<td>' + r.product_name + '</td>' +
      '<td><span class="badge ' + r.status + '">' + r.status + '</span></td>' +
      '<td class="num">' + fmt(r.price) + '</td>' +
      '<td class="num">' + fmt(r.purchase_cost_rub) + '</td>' +
      '<td class="num">' + fmt(r.logistics_per_sold_rub) + '</td>' +
      '<td class="num">' + fmt(r.comm) + '</td>' +
      '<td class="num">' + fmt(r.ad) + '</td>' +
      '<td class="num"><strong>' + fmt(r.profit) + '</strong></td>' +
      '<td class="num">' + r.margin + '%</td>' +
      '<td class="num">' + r.roi + '%</td>' +
      '<td class="num">' + (r.bep !== null ? fmt(r.bep) : '—') + '</td>' +
      '<td class="num">' + r.maxDrr + '%</td>' +
      '<td class="num"><strong>' + fmt(r.mProfit) + '</strong></td>' +
      '</tr>'
    )).join('');
  }

  ['mpFilter', 'priceShift', 'drrShift'].forEach((id) => document.getElementById(id).addEventListener('input', render));
  document.getElementById('resetBtn').addEventListener('click', () => {
    document.getElementById('mpFilter').value = 'ALL';
    document.getElementById('priceShift').value = 0;
    document.getElementById('drrShift').value = 0;
    render();
  });
  render();
</script>
</body>
</html>`;

writeFileSync(join(outDir, 'unit_economics_dashboard.html'), html, 'utf8');

console.log(`Calculated ${summary.sku_count} SKUs`);
console.log(
  `Monthly revenue: ${summary.total_monthly_revenue_rub} RUB | Profit: ${summary.total_monthly_profit_rub} RUB | Margin: ${summary.blended_margin_pct}%`
);
console.log('Status breakdown:', summary.status_counts);
console.log(`Outputs saved to: ${outDir}`);
