import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPool } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

export async function runMigrations(pool = getPool()) {
  const sql = await fs.readFile(SCHEMA_PATH, 'utf8');
  await pool.query(sql);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const pool = getPool();
  runMigrations(pool)
    .then(() => {
      console.log('Database migrations applied successfully.');
      return pool.end();
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      pool.end().finally(() => process.exit(1));
    });
}
