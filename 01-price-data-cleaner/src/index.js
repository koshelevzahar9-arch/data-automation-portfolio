import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanAndReconcile, parseCsv, toExcelCsv } from './cleaner.js';
import { generateDashboardHtml } from './dashboard.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const inputDir = process.argv[2] ? process.argv[2] : join(rootDir, 'sample_data');
const outputDir = process.argv[3] ? process.argv[3] : join(rootDir, 'output');

mkdirSync(outputDir, { recursive: true });

const files = readdirSync(inputDir)
  .filter((f) => f.toLowerCase().endsWith('.csv'))
  .sort();

const allRawRows = [];
for (const file of files) {
  const rawText = readFileSync(join(inputDir, file), 'utf8');
  allRawRows.push(...parseCsv(rawText, file));
}

const { cleanedRows, anomalies, summary } = cleanAndReconcile(allRawRows);

writeFileSync(
  join(outputDir, 'cleaned_catalog.csv'),
  toExcelCsv(cleanedRows, [
    'sku',
    'product_name',
    'category',
    'price',
    'stock',
    'inventory_value',
    'supplier',
    'phone',
    'updated_at',
    'source_file',
    'quality_flags',
  ]),
  'utf8'
);

writeFileSync(
  join(outputDir, 'anomalies_report.csv'),
  toExcelCsv(anomalies, [
    'severity',
    'source',
    'line',
    'sku',
    'product_name',
    'codes',
    'raw_price',
    'raw_stock',
    'raw_phone',
  ]),
  'utf8'
);

writeFileSync(
  join(outputDir, 'reconciliation_summary.json'),
  JSON.stringify(summary, null, 2),
  'utf8'
);

writeFileSync(
  join(outputDir, 'dashboard.html'),
  generateDashboardHtml(cleanedRows, anomalies, summary),
  'utf8'
);

console.log(`Processed ${files.length} files (${summary.input_rows} rows)`);
console.log(
  `Result: ${summary.valid_unique_skus} unique SKUs | ${summary.duplicates_merged_removed} duplicates removed | ${summary.rejected_error_rows} errors rejected | ${summary.warning_flagged_rows} warnings`
);
console.log(`Total inventory value: ${summary.total_inventory_value_rub} RUB`);
console.log(`Checksum verified: ${summary.checksum_verified}`);
console.log(`Outputs saved to: ${outputDir}`);
