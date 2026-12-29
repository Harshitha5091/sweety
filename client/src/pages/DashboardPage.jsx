import { useCallback, useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { ReadingForm } from '../components/ReadingForm.jsx';
import { ReadingsTable } from '../components/ReadingsTable.jsx';
import {
  TIME_SLOTS,
  formatAverage,
  getTodayDateString,
} from '../utils/glucose.js';

export function DashboardPage() {
  const today = getTodayDateString();

  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [todaySummary, setTodaySummary] = useState({
    count: 0,
    highest: null,
    lowest: null,
    average: null,
  });

  const [page, setPage] = useState(1);
  const [filterDate, setFilterDate] = useState('');
  const [filterSlot, setFilterSlot] = useState('');

  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [editingReading, setEditingReading] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const [listData, reportData] = await Promise.all([
        api.getReadings({
          page,
          limit: 12,
          date: filterDate,
          slot: filterSlot,
        }),
        api.getReports(today),
      ]);
      setReadings(listData.readings);
      setPagination(listData.pagination);
      setTodaySummary(reportData.daily.summary);
    } catch (err) {
      setListError(err?.message || 'Failed to load readings.');
    } finally {
      setLoading(false);
    }
  }, [page, filterDate, filterSlot, today]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveReading(payload) {
    setFeedback('');
    if (editingReading) {
      await api.updateReading(editingReading.id, payload);
      setEditingReading(null);
      setFeedback('Reading updated.');
    } else {
      await api.createReading(payload);
      setFeedback('Reading added.');
      if (page !== 1) {
        setPage(1);
      }
    }
    await loadData();
  }

  async function handleDeleteReading(reading) {
    const confirmed = window.confirm(
      `Delete your ${reading.slotLabel} reading (${reading.value} mg/dl) on ${reading.date}?`
    );
    if (!confirmed) return;

    setDeletingId(reading.id);
    setFeedback('');
    setListError('');
    try {
      await api.deleteReading(reading.id);
      if (editingReading?.id === reading.id) {
        setEditingReading(null);
      }
      setFeedback('Reading deleted.');
      await loadData();
    } catch (err) {
      setListError(err?.message || 'Failed to delete reading.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Blood Glucose Readings</h1>
          <p className="page-subtitle">
            Record up to 4 readings a day and track your daily progress.
          </p>
        </div>
        <Link to="/reports" className="btn btn-secondary">
          <BarChart3 size={16} />
          View reports
        </Link>
      </div>

      <section className="stats-strip" aria-label="Today summary">
        <div className="stat-tile">
          <div className="stat-label">Today&apos;s readings</div>
          <div className="stat-value">
            {todaySummary.count}
            <span className="stat-unit">/ 4</span>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Today&apos;s average</div>
          <div className="stat-value">
            {formatAverage(todaySummary.average)}
            {todaySummary.average !== null && <span className="stat-unit">mg/dl</span>}
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Highest today</div>
          <div className="stat-value">
            {todaySummary.highest ?? '—'}
            {todaySummary.highest !== null && <span className="stat-unit">mg/dl</span>}
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Lowest today</div>
          <div className="stat-value">
            {todaySummary.lowest ?? '—'}
            {todaySummary.lowest !== null && <span className="stat-unit">mg/dl</span>}
          </div>
        </div>
      </section>

      {feedback && (
        <div className="alert alert-success" role="status" style={{ marginBottom: 18 }}>
          {feedback}
        </div>
      )}

      <div className="dashboard-grid">
        <ReadingForm
          onSubmit={handleSaveReading}
          editingReading={editingReading}
          onCancelEdit={() => setEditingReading(null)}
          todayCount={todaySummary.count}
          today={today}
        />

        <section className="card" aria-labelledby="history-title">
          <div className="card-header">
            <div>
              <h2 id="history-title" className="card-title">
                Reading history
              </h2>
              <p className="card-subtitle">
                Filter by date or time slot, or edit any past reading.
              </p>
            </div>
          </div>

          <div className="filters-bar">
            <input
              type="date"
              aria-label="Filter by date"
              max={today}
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setPage(1);
              }}
            />
            <select
              aria-label="Filter by time slot"
              value={filterSlot}
              onChange={(e) => {
                setFilterSlot(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All slots</option>
              {TIME_SLOTS.map((slot) => (
                <option key={slot.key} value={slot.key}>
                  {slot.label}
                </option>
              ))}
            </select>
            {(filterDate || filterSlot) && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setFilterDate('');
                  setFilterSlot('');
                  setPage(1);
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          {listError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 14 }}>
              {listError}
            </div>
          )}

          <ReadingsTable
            readings={readings}
            loading={loading}
            pagination={pagination}
            onPageChange={setPage}
            onEdit={(reading) => {
              setEditingReading(reading);
              setFeedback('');
            }}
            onDelete={handleDeleteReading}
            deletingId={deletingId}
          />
        </section>
      </div>
    </main>
  );
}
