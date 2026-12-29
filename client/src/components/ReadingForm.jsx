import { useEffect, useState } from 'react';
import { Plus, Save, X } from 'lucide-react';
import {
  TIME_SLOTS,
  getTodayDateString,
  validateReadingForm,
} from '../utils/glucose.js';

export function ReadingForm({
  onSubmit,
  editingReading = null,
  onCancelEdit,
  todayCount = 0,
  today = getTodayDateString(),
}) {
  const [date, setDate] = useState(editingReading?.date || today);
  const [slot, setSlot] = useState(editingReading?.slot || 'morning_fasting');
  const [value, setValue] = useState(
    editingReading ? String(editingReading.value) : ''
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setFieldErrors({});
      setFormError('');
    } else {
      setDate(today);
      setSlot('morning_fasting');
      setValue('');
      setFieldErrors({});
      setFormError('');
    }
  }, [editingReading, today]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const errors = validateReadingForm({ date, slot, value }, today);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        date,
        slot,
        value: Number(String(value).trim()),
      });
      if (!editingReading) {
        setValue('');
      }
      setFieldErrors({});
    } catch (err) {
      if (err?.details && typeof err.details === 'object') {
        setFieldErrors(err.details);
      }
      setFormError(err?.message || 'Could not save reading. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card" aria-labelledby="reading-form-title">
      <div className="card-header">
        <div>
          <h2 id="reading-form-title" className="card-title">
            {editingReading ? 'Edit reading' : 'Log a reading'}
          </h2>
          <p className="card-subtitle">
            {editingReading
              ? 'Update the date, slot, or glucose value.'
              : `${todayCount} of 4 readings recorded for today`}
          </p>
        </div>
      </div>

      {!editingReading && (
        <div className="slot-progress" aria-hidden="true" style={{ marginBottom: 16 }}>
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`slot-dot${idx < todayCount ? ' filled' : ''}`}
            />
          ))}
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}

        <div className="field">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            name="date"
            type="date"
            max={today}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setFieldErrors((prev) => ({ ...prev, date: undefined }));
              setFormError('');
            }}
            className={fieldErrors.date ? 'input-error' : ''}
            aria-invalid={Boolean(fieldErrors.date)}
          />
          {fieldErrors.date && (
            <span className="field-error" role="alert">
              {fieldErrors.date}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="reading-slot">Time slot</label>
          <select
            id="reading-slot"
            name="slot"
            value={slot}
            onChange={(e) => {
              setSlot(e.target.value);
              setFieldErrors((prev) => ({ ...prev, slot: undefined }));
              setFormError('');
            }}
            className={fieldErrors.slot ? 'input-error' : ''}
            aria-invalid={Boolean(fieldErrors.slot)}
          >
            {TIME_SLOTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
          {fieldErrors.slot && (
            <span className="field-error" role="alert">
              {fieldErrors.slot}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="reading-value">Glucose value (mg/dl)</label>
          <input
            id="reading-value"
            name="value"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 120"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setFieldErrors((prev) => ({ ...prev, value: undefined }));
              setFormError('');
            }}
            className={fieldErrors.value ? 'input-error' : ''}
            aria-invalid={Boolean(fieldErrors.value)}
          />
          {fieldErrors.value ? (
            <span className="field-error" role="alert">
              {fieldErrors.value}
            </span>
          ) : (
            <span className="field-hint">Whole number between 40 and 600 mg/dl.</span>
          )}
        </div>

        <div className="btn-row">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {editingReading ? <Save size={16} /> : <Plus size={16} />}
            {submitting
              ? 'Saving...'
              : editingReading
                ? 'Save changes'
                : 'Add reading'}
          </button>

          {editingReading && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancelEdit}
              disabled={submitting}
            >
              <X size={16} />
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
