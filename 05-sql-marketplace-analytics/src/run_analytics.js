import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlDir = join(__dirname, '..', 'sql');

export function buildInMemoryDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(join(sqlDir, 'schema.sql'), 'utf8'));
  db.exec(readFileSync(join(sqlDir, 'seed.sql'), 'utf8'));
  return db;
}

export function loadNamedQueries() {
  const raw = readFileSync(join(sqlDir, 'analytics.sql'), 'utf8');
  return raw
    .split(/--\s*\d+\.\s*/g)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const firstNewline = chunk.indexOf('\n');
      const title = chunk.slice(0, firstNewline).trim();
      const sql = chunk.slice(firstNewline + 1).trim();
      return { title, sql };
    });
}

export function runAllAnalytics() {
  const db = buildInMemoryDb();
  const queries = loadNamedQueries();
  const results = queries.map((q) => ({
    title: q.title,
    rows: db.prepare(q.sql).all(),
  }));
  db.close();
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const block of runAllAnalytics()) {
    console.log(`\n=== ${block.title} ===`);
    console.table(block.rows);
  }
}
