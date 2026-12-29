import { getTodayDateString, parseDateString } from './dates.js';
import { normalizeSlot } from './slots.js';

export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistrationInput({ name, email, password }) {
  const errors = {};
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!trimmedName || trimmedName.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }
  if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!rawPassword || rawPassword.length < 6) {
    errors.password = 'Password must be at least 6 characters long.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      name: trimmedName,
      email: trimmedEmail,
      password: rawPassword,
    },
  };
}

export function validateLoginInput({ email, password }) {
  const errors = {};
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!rawPassword) {
    errors.password = 'Please enter your password.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      email: trimmedEmail,
      password: rawPassword,
    },
  };
}

export function validateReadingInput({ date, slot, value }, today = getTodayDateString()) {
  const errors = {};

  // Date validation
  const parsedDate = parseDateString(typeof date === 'string' ? date : '');
  if (!date || !parsedDate) {
    errors.date = 'Please select a valid date (YYYY-MM-DD).';
  } else if (parsedDate.iso > today) {
    errors.date = 'Date cannot be in the future.';
  }

  // Slot validation
  const normalizedSlot = normalizeSlot(slot);
  if (!normalizedSlot) {
    errors.slot = 'Please select a valid time slot.';
  }

  // Value validation
  const isMissing =
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '');

  let numericValue = null;
  if (isMissing) {
    errors.value = 'Please enter a glucose value.';
  } else {
    const rawStr = typeof value === 'string' ? value.trim() : String(value);
    const isWholeNumber = /^-?\d+$/.test(rawStr);
    const parsedNum = Number(rawStr);
    if (
      typeof value === 'boolean' ||
      !isWholeNumber ||
      !Number.isInteger(parsedNum) ||
      parsedNum < MIN_GLUCOSE_VALUE ||
      parsedNum > MAX_GLUCOSE_VALUE
    ) {
      errors.value = 'Value must be between 40 and 600 mg/dl.';
    } else {
      numericValue = parsedNum;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      date: parsedDate ? parsedDate.iso : null,
      slot: normalizedSlot,
      value: numericValue,
    },
  };
}
