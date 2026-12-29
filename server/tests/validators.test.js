import { describe, expect, it } from 'vitest';
import {
  formatDisplayDate,
  getMonthToDateRange,
  getPreviousMonthRange,
  parseDateString,
} from '../src/utils/dates.js';
import { validateReadingInput } from '../src/utils/validators.js';

describe('date helpers', () => {
  it('computes month-to-date and previous month ranges matching spec example', () => {
    const selected = '2026-10-15';
    expect(formatDisplayDate(selected)).toBe('15 Oct 2026');
    expect(getMonthToDateRange(selected)).toEqual({
      start: '2026-10-01',
      end: '2026-10-15',
      label: '1 Oct – 15 Oct 2026',
    });
    expect(getPreviousMonthRange(selected)).toEqual({
      start: '2026-09-01',
      end: '2026-09-30',
      label: '1 Sep – 30 Sep 2026',
    });
  });

  it('handles year rollover from January to previous December', () => {
    expect(getPreviousMonthRange('2027-01-10')).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
      label: '1 Dec – 31 Dec 2026',
    });
  });

  it('handles leap years and rejects invalid calendar dates', () => {
    expect(getPreviousMonthRange('2024-03-05')).toEqual({
      start: '2024-02-01',
      end: '2024-02-29',
      label: '1 Feb – 29 Feb 2024',
    });
    expect(getPreviousMonthRange('2026-03-05')).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
      label: '1 Feb – 28 Feb 2026',
    });
    expect(parseDateString('2026-02-30')).toBeNull();
  });
});

describe('validateReadingInput', () => {
  const TODAY = '2026-10-15';

  it('accepts valid whole-number readings inside bounds', () => {
    expect(
      validateReadingInput(
        { date: '2026-10-15', slot: 'morning_fasting', value: 40 },
        TODAY
      ).valid
    ).toBe(true);

    expect(
      validateReadingInput(
        { date: '2026-10-15', slot: 'After lunch', value: '600' },
        TODAY
      )
    ).toMatchObject({
      valid: true,
      data: { date: '2026-10-15', slot: 'after_lunch', value: 600 },
    });
  });

  it('requires a glucose value', () => {
    const result = validateReadingInput(
      { date: '2026-10-15', slot: 'after_lunch', value: '' },
      TODAY
    );
    expect(result.valid).toBe(false);
    expect(result.errors.value).toBe('Please enter a glucose value.');
  });

  it('rejects out-of-range and non-integer glucose values', () => {
    for (const badValue of [39, 601, 120.5, 'abc', -10]) {
      const result = validateReadingInput(
        { date: '2026-10-15', slot: 'after_lunch', value: badValue },
        TODAY
      );
      expect(result.valid).toBe(false);
      expect(result.errors.value).toBe('Value must be between 40 and 600 mg/dl.');
    }
  });

  it('rejects future dates', () => {
    const result = validateReadingInput(
      { date: '2026-10-16', slot: 'after_dinner', value: 130 },
      TODAY
    );
    expect(result.valid).toBe(false);
    expect(result.errors.date).toBe('Date cannot be in the future.');
  });
});
