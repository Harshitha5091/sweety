import pg from 'pg';
import { config } from '../config/env.js';

const { Pool, types } = pg;

// Return PostgreSQL DATE columns (OID 1082) as raw 'YYYY-MM-DD' strings
// so dates never shift due to server/client timezone conversion.
types.setTypeParser(1082, (value) => value);

export function createPool(connectionString = config.databaseUrl) {
  return new Pool({
    connectionString,
  });
}

let defaultPool = null;

export function getPool() {
  if (!defaultPool) {
    defaultPool = createPool();
  }
  return defaultPool;
}
