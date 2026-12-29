export const TIME_SLOTS = [
  {
    key: 'morning_fasting',
    label: 'Morning (fasting)',
    shortLabel: 'Morning',
    article: 'a',
    order: 1,
  },
  {
    key: 'after_breakfast',
    label: 'After breakfast',
    shortLabel: 'Breakfast',
    article: 'an',
    order: 2,
  },
  {
    key: 'after_lunch',
    label: 'After lunch',
    shortLabel: 'Lunch',
    article: 'an',
    order: 3,
  },
  {
    key: 'after_dinner',
    label: 'After dinner',
    shortLabel: 'Dinner',
    article: 'an',
    order: 4,
  },
];

export const MAX_READINGS_PER_DAY = 4;

const SLOT_BY_KEY = new Map(TIME_SLOTS.map((slot) => [slot.key, slot]));
const SLOT_BY_LABEL = new Map(
  TIME_SLOTS.map((slot) => [slot.label.toLowerCase(), slot])
);

export function getSlotMeta(key) {
  return SLOT_BY_KEY.get(key) || null;
}

export function normalizeSlot(input) {
  if (typeof input !== 'string') {
    return null;
  }
  const trimmed = input.trim();
  if (SLOT_BY_KEY.has(trimmed)) {
    return trimmed;
  }
  const byLabel = SLOT_BY_LABEL.get(trimmed.toLowerCase());
  return byLabel ? byLabel.key : null;
}

export function getDuplicateSlotMessage(slotKey) {
  const meta = getSlotMeta(slotKey);
  if (!meta) {
    return 'You already have a reading for this slot on this date.';
  }
  return `You already have ${meta.article} ${meta.label} reading for this date.`;
}
