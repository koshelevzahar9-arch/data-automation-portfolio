/**
 * Pure, dependency-free CSV parsing, normalization, deduplication,
 * and reconciliation utilities for supplier price-lists.
 */

export function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function detectDelimiter(headerLine) {
  let semicolons = 0;
  let commas = 0;
  let inQuotes = false;
  for (let i = 0; i < headerLine.length; i += 1) {
    const ch = headerLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ';') semicolons += 1;
      if (ch === ',') commas += 1;
    }
  }
  return semicolons >= commas ? ';' : ',';
}

export function parseCsvLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCsv(rawText, sourceFile = 'unknown.csv') {
  const cleaned = stripBom(rawText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = cleaned.split('\n').filter((line) => line.trim().length > 0);
  if (lines.length === 0) return [];

  const delimiter = detectDelimiter(lines[0]);
  const headers = parseCsvLine(lines[0], delimiter).map((h) => h.toLowerCase().trim());

  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i], delimiter);
    const row = { __source: sourceFile, __line: i + 1 };
    headers.forEach((header, idx) => {
      row[header] = values[idx] !== undefined ? values[idx] : '';
    });
    rows.push(row);
  }
  return rows;
}

export function normalizeSku(raw) {
  if (!raw) return '';
  return String(raw).trim().replace(/\s+/g, '-').toUpperCase();
}

export function normalizePrice(raw) {
  if (raw === null || raw === undefined) return null;
  let str = String(raw)
    .replace(/[\u00A0\s]/g, '')
    .replace(/₽|руб\.?|RUB/gi, '')
    .trim();

  if (!str) return null;

  // Determine decimal separator when both comma and dot are present
  const hasComma = str.includes(',');
  const hasDot = str.includes('.');
  if (hasComma && hasDot) {
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      // European format: 1.290,50
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 1,790.00
      str = str.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Only comma: if 3 digits after comma and no decimals, treat as thousands separator
    const parts = str.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      str = `${parts[0]}.${parts[1]}`;
    } else {
      str = str.replace(/,/g, '');
    }
  }

  if (!/^-?\d+(\.\d+)?$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

export function normalizeStock(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') return null;
  const str = String(raw).replace(/[\u00A0\s]/g, '');
  if (!/^-?\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

export function normalizePhone(raw) {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('9')) {
    return `+7${digits}`;
  }
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7${digits.slice(1)}`;
  }
  return null;
}

export function normalizeDate(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const ru = s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (ru) return `${ru[3]}-${ru[2]}-${ru[1]}`;
  return '';
}

export function cleanAndReconcile(rawRows) {
  const anomalies = [];
  const validCandidates = [];

  for (const row of rawRows) {
    const reasons = [];
    const warnings = [];

    const sku = normalizeSku(row.sku);
    if (!sku) reasons.push('MISSING_SKU');

    const productName = (row.product_name || '').trim().replace(/\s+/g, ' ');
    if (!productName) reasons.push('MISSING_NAME');

    const price = normalizePrice(row.price);
    if (price === null) reasons.push('INVALID_PRICE');

    const stock = normalizeStock(row.stock);
    if (stock === null) {
      reasons.push('INVALID_STOCK');
    } else if (stock < 0) {
      reasons.push('NEGATIVE_STOCK');
    }

    const phone = normalizePhone(row.phone);
    if (!phone) {
      warnings.push('INVALID_PHONE');
    }

    const category = (row.category || '').trim() || 'Без категории';
    if (!(row.category || '').trim()) {
      warnings.push('DEFAULTED_CATEGORY');
    }

    const supplier = (row.supplier || '').trim() || 'Не указан';
    const updatedAt = normalizeDate(row.updated_at);

    if (reasons.length > 0) {
      anomalies.push({
        source: row.__source,
        line: row.__line,
        sku: row.sku || '',
        product_name: row.product_name || '',
        severity: 'ERROR',
        codes: reasons.join('|'),
        raw_price: row.price || '',
        raw_stock: row.stock || '',
        raw_phone: row.phone || '',
      });
      continue;
    }

    if (warnings.length > 0) {
      anomalies.push({
        source: row.__source,
        line: row.__line,
        sku,
        product_name: productName,
        severity: 'WARNING',
        codes: warnings.join('|'),
        raw_price: row.price || '',
        raw_stock: row.stock || '',
        raw_phone: row.phone || '',
      });
    }

    validCandidates.push({
      sku,
      product_name: productName,
      category,
      price,
      stock,
      inventory_value: Math.round(price * stock * 100) / 100,
      supplier,
      phone: phone || '',
      updated_at: updatedAt,
      source_file: row.__source,
      quality_flags: warnings.join('|'),
    });
  }

  // Deduplicate by SKU: keep record with latest updated_at; on tie, prefer fewer warnings
  const bySku = new Map();
  let duplicatesRemoved = 0;
  const duplicateEvents = [];

  for (const item of validCandidates) {
    if (!bySku.has(item.sku)) {
      bySku.set(item.sku, item);
      continue;
    }
    const existing = bySku.get(item.sku);
    duplicatesRemoved += 1;
    const itemIsNewer = item.updated_at > existing.updated_at;
    const sameDateBetterQuality =
      item.updated_at === existing.updated_at &&
      item.quality_flags.length < existing.quality_flags.length;

    if (itemIsNewer || sameDateBetterQuality) {
      duplicateEvents.push({
        sku: item.sku,
        dropped_source: existing.source_file,
        dropped_date: existing.updated_at,
        dropped_price: existing.price,
        kept_source: item.source_file,
        kept_date: item.updated_at,
        kept_price: item.price,
      });
      bySku.set(item.sku, item);
    } else {
      duplicateEvents.push({
        sku: item.sku,
        dropped_source: item.source_file,
        dropped_date: item.updated_at,
        dropped_price: item.price,
        kept_source: existing.source_file,
        kept_date: existing.updated_at,
        kept_price: existing.price,
      });
    }
  }

  const cleanedRows = Array.from(bySku.values()).sort((a, b) => a.sku.localeCompare(b.sku));
  const errorRowsCount = anomalies.filter((a) => a.severity === 'ERROR').length;
  const warningRowsCount = anomalies.filter((a) => a.severity === 'WARNING').length;

  const bySupplier = {};
  let totalStockUnits = 0;
  let totalInventoryValue = 0;

  for (const r of cleanedRows) {
    totalStockUnits += r.stock;
    totalInventoryValue += r.inventory_value;
    if (!bySupplier[r.supplier]) {
      bySupplier[r.supplier] = { sku_count: 0, stock_units: 0, inventory_value: 0 };
    }
    bySupplier[r.supplier].sku_count += 1;
    bySupplier[r.supplier].stock_units += r.stock;
    bySupplier[r.supplier].inventory_value =
      Math.round((bySupplier[r.supplier].inventory_value + r.inventory_value) * 100) / 100;
  }

  const errorCodeCounts = {};
  for (const a of anomalies) {
    for (const code of a.codes.split('|')) {
      errorCodeCounts[code] = (errorCodeCounts[code] || 0) + 1;
    }
  }

  const checksumOk =
    rawRows.length === cleanedRows.length + duplicatesRemoved + errorRowsCount;

  const summary = {
    input_rows: rawRows.length,
    valid_unique_skus: cleanedRows.length,
    duplicates_merged_removed: duplicatesRemoved,
    rejected_error_rows: errorRowsCount,
    warning_flagged_rows: warningRowsCount,
    total_stock_units: totalStockUnits,
    total_inventory_value_rub: Math.round(totalInventoryValue * 100) / 100,
    checksum_verified: checksumOk,
    by_supplier: bySupplier,
    anomaly_code_counts: errorCodeCounts,
    duplicate_events: duplicateEvents,
  };

  return { cleanedRows, anomalies, summary };
}

export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toExcelCsv(rows, columns) {
  const header = columns.map(escapeCsvCell).join(';');
  const body = rows.map((row) => columns.map((col) => escapeCsvCell(row[col])).join(';'));
  // UTF-8 BOM + semicolon delimiter ensures instant Cyrillic compatibility in Russian Excel
  return '\uFEFF' + [header, ...body].join('\r\n');
}
