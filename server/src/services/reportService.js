import {
  formatDisplayDate,
  getMonthToDateRange,
  getPreviousMonthRange,
  parseDateString,
} from '../utils/dates.js';
import { AppError } from '../utils/errors.js';
import { formatReading, sortReadingsByDateAndSlot } from './readingService.js';

export function calculateSummary(readings) {
  if (readings.length === 0) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  let highest = -Infinity;
  let lowest = Infinity;
  let sum = 0;

  for (const reading of readings) {
    const val = reading.value;
    if (val > highest) highest = val;
    if (val < lowest) lowest = val;
    sum += val;
  }

  const average = Math.round((sum / readings.length) * 10) / 10;

  return {
    count: readings.length,
    highest,
    lowest,
    average,
  };
}

function buildDailyAverages(readings) {
  const byDate = new Map();
  for (const reading of readings) {
    if (!byDate.has(reading.date)) {
      byDate.set(reading.date, []);
    }
    byDate.get(reading.date).push(reading.value);
  }

  return [...byDate.entries()]
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([date, values]) => {
      const sum = values.reduce((acc, v) => acc + v, 0);
      return {
        date,
        label: formatDisplayDate(date).replace(/\s\d{4}$/, ''),
        average: Math.round((sum / values.length) * 10) / 10,
        highest: Math.max(...values),
        lowest: Math.min(...values),
        count: values.length,
      };
    });
}

async function fetchReadingsInRange(pool, userId, startDate, endDate) {
  const result = await pool.query(
    `SELECT id, reading_date, slot, value_mg_dl, created_at, updated_at
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     ORDER BY reading_date ASC`,
    [userId, startDate, endDate]
  );

  return sortReadingsByDateAndSlot(result.rows.map(formatReading), 'asc');
}

export async function getReports(pool, userId, dateParam, today) {
  const selectedDate = dateParam ? dateParam.trim() : today;
  const parsed = parseDateString(selectedDate);
  if (!parsed) {
    throw new AppError(400, 'Please select a valid date (YYYY-MM-DD).');
  }

  const mtdRange = getMonthToDateRange(parsed.iso);
  const monthlyRange = getPreviousMonthRange(parsed.iso);

  const [dailyRows, mtdRows, monthlyRows] = await Promise.all([
    fetchReadingsInRange(pool, userId, parsed.iso, parsed.iso),
    fetchReadingsInRange(pool, userId, mtdRange.start, mtdRange.end),
    fetchReadingsInRange(pool, userId, monthlyRange.start, monthlyRange.end),
  ]);

  return {
    selectedDate: parsed.iso,
    daily: {
      range: {
        start: parsed.iso,
        end: parsed.iso,
        label: formatDisplayDate(parsed.iso),
      },
      summary: calculateSummary(dailyRows),
      readings: dailyRows,
    },
    monthToDate: {
      range: mtdRange,
      summary: calculateSummary(mtdRows),
      series: buildDailyAverages(mtdRows),
      readings: mtdRows,
    },
    monthly: {
      range: monthlyRange,
      summary: calculateSummary(monthlyRows),
      series: buildDailyAverages(monthlyRows),
      readings: monthlyRows,
    },
  };
}
