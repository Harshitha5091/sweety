import { toDateOnlyString, parseDateString } from '../utils/dates.js';
import { AppError } from '../utils/errors.js';
import {
  MAX_READINGS_PER_DAY,
  getDuplicateSlotMessage,
  getSlotMeta,
  normalizeSlot,
} from '../utils/slots.js';
import { validateReadingInput } from '../utils/validators.js';

export function formatReading(row) {
  const meta = getSlotMeta(row.slot);
  return {
    id: Number(row.id),
    date: toDateOnlyString(row.reading_date),
    slot: row.slot,
    slotLabel: meta ? meta.label : row.slot,
    slotOrder: meta ? meta.order : 99,
    value: Number(row.value_mg_dl),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function sortReadingsByDateAndSlot(readings, direction = 'desc') {
  return [...readings].sort((a, b) => {
    if (a.date !== b.date) {
      return direction === 'asc'
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date);
    }
    return direction === 'asc'
      ? a.slotOrder - b.slotOrder
      : b.slotOrder - a.slotOrder;
  });
}

async function checkDailyConstraints(pool, userId, date, slot, excludeId = null) {
  const params = [userId, date];
  let query = `SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2`;
  if (excludeId !== null) {
    params.push(excludeId);
    query += ` AND id <> $3`;
  }

  const existing = await pool.query(query, params);
  const rows = existing.rows;

  // Enforce the daily cap first when all 4 slots for that day are already taken
  if (rows.length >= MAX_READINGS_PER_DAY) {
    throw new AppError(409, 'You can add only 4 readings per day.', {
      date: 'You can add only 4 readings per day.',
    });
  }

  const duplicate = rows.find((row) => row.slot === slot);
  if (duplicate) {
    const message = getDuplicateSlotMessage(slot);
    throw new AppError(409, message, { slot: message });
  }
}

export async function listReadings(pool, userId, query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(100, Math.max(1, rawLimit))
    : 20;
  const offset = (page - 1) * limit;

  const conditions = ['user_id = $1'];
  const params = [userId];

  if (query.date) {
    const parsed = parseDateString(query.date);
    if (!parsed) {
      throw new AppError(400, 'Please select a valid date (YYYY-MM-DD).');
    }
    params.push(parsed.iso);
    conditions.push(`reading_date = $${params.length}`);
  }

  if (query.from) {
    const parsed = parseDateString(query.from);
    if (!parsed) {
      throw new AppError(400, 'Please provide a valid "from" date (YYYY-MM-DD).');
    }
    params.push(parsed.iso);
    conditions.push(`reading_date >= $${params.length}`);
  }

  if (query.to) {
    const parsed = parseDateString(query.to);
    if (!parsed) {
      throw new AppError(400, 'Please provide a valid "to" date (YYYY-MM-DD).');
    }
    params.push(parsed.iso);
    conditions.push(`reading_date <= $${params.length}`);
  }

  if (query.slot) {
    const normalized = normalizeSlot(query.slot);
    if (!normalized) {
      throw new AppError(400, 'Please select a valid time slot.');
    }
    params.push(normalized);
    conditions.push(`slot = $${params.length}`);
  }

  const whereClause = conditions.join(' AND ');

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
    params
  );
  const total = Number(countResult.rows[0]?.total || 0);

  const listParams = [...params, limit, offset];
  const rowsResult = await pool.query(
    `SELECT id, reading_date, slot, value_mg_dl, created_at, updated_at
     FROM readings
     WHERE ${whereClause}
     ORDER BY reading_date DESC,
       CASE slot
         WHEN 'morning_fasting' THEN 1
         WHEN 'after_breakfast' THEN 2
         WHEN 'after_lunch' THEN 3
         WHEN 'after_dinner' THEN 4
         ELSE 5
       END DESC
     LIMIT $${listParams.length - 1}
     OFFSET $${listParams.length}`,
    listParams
  );

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const readings = rowsResult.rows.map(formatReading);

  return {
    readings,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1 && totalPages > 0,
    },
  };
}

export async function getReadingById(pool, userId, readingId) {
  const id = Number.parseInt(readingId, 10);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid reading ID.');
  }

  const result = await pool.query(
    `SELECT id, reading_date, slot, value_mg_dl, created_at, updated_at
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, 'Reading not found.');
  }

  return formatReading(result.rows[0]);
}

export async function createReading(pool, userId, input, today) {
  const { valid, errors, data } = validateReadingInput(input, today);
  if (!valid) {
    const firstMessage = Object.values(errors)[0];
    throw new AppError(400, firstMessage, errors);
  }

  await checkDailyConstraints(pool, userId, data.date, data.slot);

  try {
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date, slot, value_mg_dl, created_at, updated_at`,
      [userId, data.date, data.slot, data.value]
    );
    return formatReading(result.rows[0]);
  } catch (err) {
    if (err?.code === '23505') {
      const message = getDuplicateSlotMessage(data.slot);
      throw new AppError(409, message, { slot: message });
    }
    throw err;
  }
}

export async function updateReading(pool, userId, readingId, input, today) {
  const id = Number.parseInt(readingId, 10);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid reading ID.');
  }

  const existing = await pool.query(
    `SELECT id FROM readings WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  if (existing.rows.length === 0) {
    throw new AppError(404, 'Reading not found.');
  }

  const { valid, errors, data } = validateReadingInput(input, today);
  if (!valid) {
    const firstMessage = Object.values(errors)[0];
    throw new AppError(400, firstMessage, errors);
  }

  await checkDailyConstraints(pool, userId, data.date, data.slot, id);

  try {
    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1,
           slot = $2,
           value_mg_dl = $3,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date, slot, value_mg_dl, created_at, updated_at`,
      [data.date, data.slot, data.value, id, userId]
    );
    return formatReading(result.rows[0]);
  } catch (err) {
    if (err?.code === '23505') {
      const message = getDuplicateSlotMessage(data.slot);
      throw new AppError(409, message, { slot: message });
    }
    throw err;
  }
}

export async function deleteReading(pool, userId, readingId) {
  const id = Number.parseInt(readingId, 10);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid reading ID.');
  }

  const result = await pool.query(
    `DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id`,
    [id, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, 'Reading not found.');
  }

  return { id: Number(result.rows[0].id) };
}
