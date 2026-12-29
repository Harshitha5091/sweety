import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations } from './migrate.js';
import { getPool } from './pool.js';
import { getTodayDateString, getPreviousMonthRange } from '../utils/dates.js';

export const DEMO_USER = {
  name: 'Aarav Sharma',
  email: 'demo@sweety.app',
  password: 'Password123!',
};

function formatDate(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function deterministicOffset(day, slotIndex) {
  return ((day * 17 + slotIndex * 11) % 27) - 13;
}

export function buildSampleReadings(todayStr = getTodayDateString()) {
  const [year, month, todayDay] = todayStr.split('-').map(Number);
  const prevMonthRange = getPreviousMonthRange(todayStr);
  const [prevYear, prevMonth, prevLastDay] = prevMonthRange.end
    .split('-')
    .map(Number);

  const slotConfigs = [
    { key: 'morning_fasting', base: 102 },
    { key: 'after_breakfast', base: 146 },
    { key: 'after_lunch', base: 152 },
    { key: 'after_dinner', base: 138 },
  ];

  const rows = [];

  // Previous full month: realistic daily entries (3–4 per day, skipping a few days)
  for (let day = 1; day <= prevLastDay; day += 1) {
    if (day % 9 === 0) continue; // realistic missed day
    const date = formatDate(prevYear, prevMonth, day);
    slotConfigs.forEach((slot, idx) => {
      if (day % 5 === 0 && idx === 3) return; // occasional 3-reading day
      const drift = day === 14 && idx === 2 ? 48 : deterministicOffset(day, idx);
      const value = Math.max(72, Math.min(265, slot.base + drift));
      rows.push({ date, slot: slot.key, value });
    });
  }

  // Current month up to today: leave room on today for demoing adding a reading!
  for (let day = 1; day <= todayDay; day += 1) {
    const date = formatDate(year, month, day);
    slotConfigs.forEach((slot, idx) => {
      if (day === todayDay && idx >= 2) return; // leave Lunch & Dinner open today
      if (day < todayDay && day % 6 === 0 && idx === 1) return;
      const drift =
        day === Math.max(1, todayDay - 2) && idx === 1
          ? 36
          : deterministicOffset(day + 7, idx);
      const value = Math.max(76, Math.min(250, slot.base - 4 + drift));
      rows.push({ date, slot: slot.key, value });
    });
  }

  return rows;
}

export async function seedDatabase(pool = getPool()) {
  await runMigrations(pool);

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [
    DEMO_USER.email,
  ]);

  let userId;
  if (existing.rows.length > 0) {
    userId = Number(existing.rows[0].id);
  } else {
    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    const created = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );
    userId = Number(created.rows[0].id);
  }

  const samples = buildSampleReadings();
  let inserted = 0;

  for (const row of samples) {
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, slot) DO NOTHING
       RETURNING id`,
      [userId, row.date, row.slot, row.value]
    );
    inserted += result.rowCount || 0;
  }

  return { userId, email: DEMO_USER.email, inserted, totalSampleRows: samples.length };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const pool = getPool();
  seedDatabase(pool)
    .then((result) => {
      console.log(
        `Seeded demo user (${result.email}) with ${result.inserted} new readings (${result.totalSampleRows} total sample rows).`
      );
      console.log(`Demo login password: ${DEMO_USER.password}`);
      return pool.end();
    })
    .catch((err) => {
      console.error('Seeding failed:', err);
      pool.end().finally(() => process.exit(1));
    });
}
