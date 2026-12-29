import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newDb } from 'pg-mem';
import { createApp } from '../src/app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_SQL = fs.readFileSync(
  path.resolve(__dirname, '../src/db/schema.sql'),
  'utf8'
);

export async function createTestContext({ today = '2026-10-15' } = {}) {
  const db = newDb({ autoCreateForeignKeyIndices: true });
  db.public.none(SCHEMA_SQL);

  const { Pool } = db.adapters.createPg();
  const pool = new Pool();

  const app = createApp({
    pool,
    getToday: () => today,
    clientOrigin: '*',
  });

  return { app, pool, db };
}
