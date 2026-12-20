import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlDir = join(__dirname, '..', 'sql');

export function runDataQualityAudit() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(join(sqlDir, 'staging.sql'), 'utf8'));
  const rows = db.prepare(readFileSync(join(sqlDir, 'dq_checks.sql'), 'utf8')).all();
  db.close();
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.table(runDataQualityAudit());
}
