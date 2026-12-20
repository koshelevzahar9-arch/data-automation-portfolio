function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtRub(num) {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num) + ' ₽';
}

export function generateDashboardHtml(cleanedRows, anomalies, summary) {
  const supplierEntries = Object.entries(summary.by_supplier).sort(
    (a, b) => b[1].inventory_value - a[1].inventory_value
  );
  const maxSupplierValue = Math.max(1, ...supplierEntries.map(([, s]) => s.inventory_value));

  const anomalyEntries = Object.entries(summary.anomaly_code_counts).sort((a, b) => b[1] - a[1]);
  const maxAnomalyCount = Math.max(1, ...anomalyEntries.map(([, c]) => c));

  const supplierBars = supplierEntries
    .map(([name, stats]) => {
      const pct = Math.round((stats.inventory_value / maxSupplierValue) * 100);
      return `
        <div class="bar-row">
          <div class="bar-label">${escapeHtml(name)} <span>(${stats.sku_count} SKU · ${stats.stock_units} шт.)</span></div>
          <div class="bar-track"><div class="bar-fill blue" style="width:${pct}%"></div></div>
          <div class="bar-value">${escapeHtml(fmtRub(stats.inventory_value))}</div>
        </div>`;
    })
    .join('\n');

  const anomalyBars = anomalyEntries
    .map(([code, count]) => {
      const pct = Math.round((count / maxAnomalyCount) * 100);
      return `
        <div class="bar-row">
          <div class="bar-label"><code>${escapeHtml(code)}</code></div>
          <div class="bar-track"><div class="bar-fill amber" style="width:${pct}%"></div></div>
          <div class="bar-value">${count}</div>
        </div>`;
    })
    .join('\n');

  const tableRows = cleanedRows
    .map(
      (r) => `
      <tr>
        <td><strong>${escapeHtml(r.sku)}</strong></td>
        <td>${escapeHtml(r.product_name)}</td>
        <td>${escapeHtml(r.category)}</td>
        <td class="num">${escapeHtml(fmtRub(r.price))}</td>
        <td class="num">${r.stock}</td>
        <td class="num">${escapeHtml(fmtRub(r.inventory_value))}</td>
        <td>${escapeHtml(r.supplier)}</td>
        <td>${escapeHtml(r.phone || '—')}</td>
        <td>${escapeHtml(r.updated_at || '—')}</td>
      </tr>`
    )
    .join('\n');

  const anomalyRows = anomalies
    .map(
      (a) => `
      <tr>
        <td><span class="badge ${a.severity === 'ERROR' ? 'err' : 'warn'}">${escapeHtml(a.severity)}</span></td>
        <td>${escapeHtml(a.source)}:${a.line}</td>
        <td>${escapeHtml(a.sku || '—')}</td>
        <td><code>${escapeHtml(a.codes)}</code></td>
        <td>${escapeHtml(a.product_name || '—')}</td>
      </tr>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Отчёт очистки и сверки прайсов</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: "Segoe UI", system-ui, sans-serif; background: #f1f5f9; color: #0f172a; padding: 28px; line-height: 1.45; }
  .wrap { max-width: 1180px; margin: 0 auto; }
  header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
  h1 { font-size: 22px; }
  .status { padding: 6px 12px; border-radius: 999px; font-weight: 600; font-size: 13px; background: ${summary.checksum_verified ? '#dcfce7; color:#166534' : '#fee2e2; color:#991b1b'}; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; margin-bottom: 20px; }
  .kpi { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; }
  .kpi .label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
  .kpi .val { font-size: 22px; font-weight: 700; margin-top: 4px; color: #0f172a; }
  .grid-2 { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; margin-bottom: 20px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 18px; margin-bottom: 16px; }
  .card h2 { font-size: 15px; margin-bottom: 12px; color: #1e293b; }
  .bar-row { display: grid; grid-template-columns: 220px 1fr 120px; align-items: center; gap: 10px; margin-bottom: 9px; font-size: 13px; }
  .bar-label span { color: #64748b; font-size: 12px; }
  .bar-track { background: #e2e8f0; height: 10px; border-radius: 999px; overflow: hidden; }
  .bar-fill.blue { background: #2563eb; height: 100%; border-radius: 999px; }
  .bar-fill.amber { background: #f59e0b; height: 100%; border-radius: 999px; }
  .bar-value { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
  .search { width: 100%; max-width: 340px; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 7px; margin-bottom: 12px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
  th { background: #f8fafc; font-weight: 600; color: #334155; }
  td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .badge { display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 4px; }
  .badge.err { background: #fee2e2; color: #991b1b; }
  .badge.warn { background: #fef3c7; color: #92400e; }
  @media (max-width: 860px) { .grid-2 { grid-template-columns: 1fr; } .bar-row { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>Отчёт очистки и сверки прайс-листов</h1>
      <div style="color:#64748b;font-size:13px;">Автоматическая нормализация, дедупликация по SKU и контроль качества · Захар Кошелев (@Suharik237)</div>
    </div>
    <div class="status">${summary.checksum_verified ? 'Контрольная сумма сошлась ✓' : 'Расхождение контрольной суммы ✗'}</div>
  </header>

  <div class="kpis">
    <div class="kpi"><div class="label">Входящих строк</div><div class="val">${summary.input_rows}</div></div>
    <div class="kpi"><div class="label">Уникальных SKU</div><div class="val">${summary.valid_unique_skus}</div></div>
    <div class="kpi"><div class="label">Убрано дублей</div><div class="val">${summary.duplicates_merged_removed}</div></div>
    <div class="kpi"><div class="label">Отклонено ошибок</div><div class="val">${summary.rejected_error_rows}</div></div>
    <div class="kpi"><div class="label">Остаток всего</div><div class="val">${summary.total_stock_units} шт.</div></div>
    <div class="kpi"><div class="label">Стоимость остатков</div><div class="val">${escapeHtml(fmtRub(summary.total_inventory_value_rub))}</div></div>
  </div>

  <div class="grid-2">
    <div class="card">
      <h2>Стоимость остатков по поставщикам</h2>
      ${supplierBars}
    </div>
    <div class="card">
      <h2>Структура найденных аномалий</h2>
      ${anomalyBars}
    </div>
  </div>

  <div class="card">
    <h2>Очищенный каталог товаров (${cleanedRows.length} SKU)</h2>
    <input id="q" class="search" type="search" placeholder="Поиск по SKU, названию, категории, поставщику..." />
    <div style="overflow-x:auto;">
      <table id="catalog">
        <thead>
          <tr><th>SKU</th><th>Товар</th><th>Категория</th><th>Цена</th><th>Остаток</th><th>Сумма</th><th>Поставщик</th><th>Телефон</th><th>Обновлён</th></tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
  </div>

  <div class="card">
    <h2>Реестр ошибок и предупреждений (${anomalies.length})</h2>
    <div style="overflow-x:auto;">
      <table>
        <thead><tr><th>Уровень</th><th>Файл:строка</th><th>SKU</th><th>Коды</th><th>Товар</th></tr></thead>
        <tbody>${anomalyRows}</tbody>
      </table>
    </div>
  </div>
</div>
<script>
  const input = document.getElementById('q');
  const rows = Array.from(document.querySelectorAll('#catalog tbody tr'));
  input.addEventListener('input', () => {
    const term = input.value.trim().toLowerCase();
    for (const tr of rows) {
      tr.style.display = tr.textContent.toLowerCase().includes(term) ? '' : 'none';
    }
  });
</script>
</body>
</html>`;
}
