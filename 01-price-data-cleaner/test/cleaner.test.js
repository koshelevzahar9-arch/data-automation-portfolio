import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanAndReconcile,
  detectDelimiter,
  normalizePhone,
  normalizePrice,
  normalizeSku,
  parseCsv,
  toExcelCsv,
} from '../src/cleaner.js';

describe('Price Data Cleaner', () => {
  it('detects semicolon vs comma delimiters', () => {
    assert.equal(detectDelimiter('sku;name;price'), ';');
    assert.equal(detectDelimiter('sku,name,price'), ',');
  });

  it('normalizes mixed Russian and US price formats', () => {
    assert.equal(normalizePrice('1 290,50 ₽'), 1290.5);
    assert.equal(normalizePrice('650 руб.'), 650);
    assert.equal(normalizePrice('1,790.00'), 1790);
    assert.equal(normalizePrice('1.290,50'), 1290.5);
    assert.equal(normalizePrice('бесплатно'), null);
    assert.equal(normalizePrice('-100'), null);
  });

  it('normalizes Russian phone numbers', () => {
    assert.equal(normalizePhone('8 (912) 345-67-89'), '+79123456789');
    assert.equal(normalizePhone('9167778899'), '+79167778899');
    assert.equal(normalizePhone('79051112233'), '+79051112233');
    assert.equal(normalizePhone('invalid-phone'), null);
  });

  it('normalizes SKUs and deduplicates keeping latest updated_at', () => {
    assert.equal(normalizeSku('  wb 1001 '), 'WB-1001');
    const raw = [
      {
        __source: 'a.csv',
        __line: 2,
        sku: 'wb-1001',
        product_name: 'Кружка',
        category: 'Посуда',
        price: '1 290,50 ₽',
        stock: '10',
        supplier: 'A',
        phone: '89123456789',
        updated_at: '2026-12-10',
      },
      {
        __source: 'b.csv',
        __line: 3,
        sku: 'WB-1001',
        product_name: 'Кружка',
        category: 'Посуда',
        price: '1190',
        stock: '20',
        supplier: 'A',
        phone: '+79123456789',
        updated_at: '2026-12-15',
      },
    ];
    const { cleanedRows, summary } = cleanAndReconcile(raw);
    assert.equal(cleanedRows.length, 1);
    assert.equal(cleanedRows[0].price, 1190);
    assert.equal(cleanedRows[0].stock, 20);
    assert.equal(summary.duplicates_merged_removed, 1);
    assert.equal(summary.checksum_verified, true);
  });

  it('rejects invalid rows and preserves checksum integrity', () => {
    const csv = `\uFEFFsku;product_name;category;price;stock;supplier;phone;updated_at
;No SKU;Cat;100;5;S;+79123456789;2026-12-01
OK-1;Valid;;"1 000,00";-2;S;bad;2026-12-01
OK-2;Good;Cat;"500,50";4;S;89167778899;2026-12-02`;
    const rows = parseCsv(csv, 'test.csv');
    const { cleanedRows, anomalies, summary } = cleanAndReconcile(rows);
    assert.equal(cleanedRows.length, 1);
    assert.equal(cleanedRows[0].inventory_value, 2002);
    assert.equal(summary.rejected_error_rows, 2);
    assert.equal(summary.checksum_verified, true);
    assert.ok(anomalies.some((a) => a.codes.includes('MISSING_SKU')));
    assert.ok(anomalies.some((a) => a.codes.includes('NEGATIVE_STOCK')));
  });

  it('generates UTF-8 BOM CSV compatible with Excel', () => {
    const out = toExcelCsv([{ sku: 'WB-1', name: 'Тест;Товар' }], ['sku', 'name']);
    assert.equal(out.charCodeAt(0), 0xfeff);
    assert.ok(out.includes('"Тест;Товар"'));
  });
});
