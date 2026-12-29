import { createApp } from './app.js';
import { config } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { getPool } from './db/pool.js';

async function start() {
  const pool = getPool();
  await runMigrations(pool);

  const app = createApp({ pool });
  app.listen(config.port, () => {
    console.log(`Sweety API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start Sweety API:', err);
  process.exit(1);
});
