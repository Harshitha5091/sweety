const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getTodayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const day = pad2(now.getDate());
  return `${year}-${month}-${day}`;
}

export function parseDateString(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const match = DATE_REGEX.exec(value.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  // Verify calendar validity (e.g. reject 2026-02-30)
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day, iso: `${match[1]}-${match[2]}-${match[3]}` };
}

export function toDateOnlyString(value) {
  if (typeof value === 'string') {
    const parsed = parseDateString(value.slice(0, 10));
    return parsed ? parsed.iso : value.slice(0, 10);
  }
  if (value instanceof Date) {
    return `${value.getUTCFullYear()}-${pad2(value.getUTCMonth() + 1)}-${pad2(value.getUTCDate())}`;
  }
  return String(value);
}

export function formatDisplayDate(dateStr) {
  const parsed = parseDateString(dateStr);
  if (!parsed) {
    return dateStr;
  }
  return `${parsed.day} ${SHORT_MONTHS[parsed.month - 1]} ${parsed.year}`;
}

export function formatShortRangeLabel(startStr, endStr) {
  const start = parseDateString(startStr);
  const end = parseDateString(endStr);
  if (!start || !end) {
    return `${startStr} – ${endStr}`;
  }
  if (start.iso === end.iso) {
    return formatDisplayDate(start.iso);
  }
  if (start.year === end.year) {
    return `${start.day} ${SHORT_MONTHS[start.month - 1]} – ${end.day} ${SHORT_MONTHS[end.month - 1]} ${end.year}`;
  }
  return `${formatDisplayDate(start.iso)} – ${formatDisplayDate(end.iso)}`;
}

export function getMonthToDateRange(dateStr) {
  const parsed = parseDateString(dateStr);
  if (!parsed) {
    throw new Error(`Invalid date: ${dateStr}`);
  }
  const start = `${parsed.year}-${pad2(parsed.month)}-01`;
  const end = parsed.iso;
  return {
    start,
    end,
    label: formatShortRangeLabel(start, end),
  };
}

export function getPreviousMonthRange(dateStr) {
  const parsed = parseDateString(dateStr);
  if (!parsed) {
    throw new Error(`Invalid date: ${dateStr}`);
  }
  let prevYear = parsed.year;
  let prevMonth = parsed.month - 1;
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear -= 1;
  }
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  const start = `${prevYear}-${pad2(prevMonth)}-01`;
  const end = `${prevYear}-${pad2(prevMonth)}-${pad2(lastDay)}`;
  return {
    start,
    end,
    label: formatShortRangeLabel(start, end),
  };
}
