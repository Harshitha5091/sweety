export const TIME_SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)', article: 'a' },
  { key: 'after_breakfast', label: 'After breakfast', article: 'an' },
  { key: 'after_lunch', label: 'After lunch', article: 'an' },
  { key: 'after_dinner', label: 'After dinner', article: 'an' },
];

export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function getTodayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.slice(0, 10));
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return `${day} ${SHORT_MONTHS[month - 1]} ${year}`;
}

export function getSlotLabel(slotKey) {
  const found = TIME_SLOTS.find((slot) => slot.key === slotKey);
  return found ? found.label : slotKey;
}

export function getGlucoseLevel(value) {
  if (value < 70) return { label: 'Low', className: 'level-low' };
  if (value <= 140) return { label: 'In range', className: 'level-normal' };
  if (value <= 180) return { label: 'Elevated', className: 'level-elevated' };
  return { label: 'High', className: 'level-high' };
}

export function validateReadingForm(
  { date, slot, value },
  today = getTodayDateString()
) {
  const errors = {};

  if (!date) {
    errors.date = 'Please select a valid date.';
  } else if (date > today) {
    errors.date = 'Date cannot be in the future.';
  }

  if (!TIME_SLOTS.some((item) => item.key === slot)) {
    errors.slot = 'Please select a valid time slot.';
  }

  const trimmed = value === undefined || value === null ? '' : String(value).trim();
  if (trimmed === '') {
    errors.value = 'Please enter a glucose value.';
  } else {
    const isWholeNumber = /^-?\d+$/.test(trimmed);
    const num = Number(trimmed);
    if (
      !isWholeNumber ||
      !Number.isInteger(num) ||
      num < MIN_GLUCOSE_VALUE ||
      num > MAX_GLUCOSE_VALUE
    ) {
      errors.value = 'Value must be between 40 and 600 mg/dl.';
    }
  }

  return errors;
}

export function formatAverage(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toFixed(1);
}
