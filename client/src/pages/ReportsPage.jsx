import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { api } from '../api/client.js';
import { ReportCard } from '../components/ReportCard.jsx';
import { TrendChart } from '../components/TrendChart.jsx';
import { getGlucoseLevel, getTodayDateString } from '../utils/glucose.js';

export function ReportsPage() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [chartMode, setChartMode] = useState('monthly');
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .getReports(selectedDate)
      .then((data) => {
        if (!cancelled) {
          setReports(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || 'Failed to load reports.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const activeChartReport =
    chartMode === 'monthToDate' ? reports?.monthToDate : reports?.monthly;

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Glucose Reports</h1>
          <p className="page-subtitle">
            Compare your daily snapshot, month-to-date progress, and previous month.
          </p>
        </div>

        <div className="date-picker-group">
          <CalendarDays size={16} color="#0f766e" aria-hidden="true" />
          <label htmlFor="report-date">Report date</label>
          <input
            id="report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
          />
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      {loading || !reports ? (
        <div className="loading-screen">Loading reports...</div>
      ) : (
        <>
          <section className="reports-grid" aria-label="Report summaries">
            <ReportCard title="Daily report" report={reports.daily} />
            <ReportCard title="Month-to-date" report={reports.monthToDate} />
            <ReportCard title="Monthly (previous month)" report={reports.monthly} />
          </section>

          <section className="reports-lower-grid">
            <article className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Daily readings</h2>
                  <p className="card-subtitle">{reports.daily.range.label}</p>
                </div>
              </div>

              {reports.daily.readings.length === 0 ? (
                <div className="empty-state" style={{ padding: '26px 12px' }}>
                  <h3>No readings for this day</h3>
                  <p>Pick another date or add a reading from the dashboard.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="readings-table">
                    <thead>
                      <tr>
                        <th>Slot</th>
                        <th>Value</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.daily.readings.map((reading) => {
                        const level = getGlucoseLevel(reading.value);
                        return (
                          <tr key={reading.id}>
                            <td>
                              <span className="slot-badge">{reading.slotLabel}</span>
                            </td>
                            <td className="value-cell">
                              {reading.value}{' '}
                              <span className="stat-unit">mg/dl</span>
                            </td>
                            <td>
                              <span className={`level-badge ${level.className}`}>
                                {level.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <article className="card">
              <div className="card-header" style={{ flexWrap: 'wrap' }}>
                <div>
                  <h2 className="card-title">Glucose trend</h2>
                  <p className="card-subtitle">
                    {activeChartReport?.range?.label || '—'}
                  </p>
                </div>

                <div className="chart-tabs" role="tablist" aria-label="Trend period">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartMode === 'monthToDate'}
                    className={`chart-tab${chartMode === 'monthToDate' ? ' active' : ''}`}
                    onClick={() => setChartMode('monthToDate')}
                  >
                    Month-to-date
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartMode === 'monthly'}
                    className={`chart-tab${chartMode === 'monthly' ? ' active' : ''}`}
                    onClick={() => setChartMode('monthly')}
                  >
                    Previous month
                  </button>
                </div>
              </div>

              <TrendChart
                series={activeChartReport?.series || []}
                rangeLabel={activeChartReport?.range?.label || ''}
              />
            </article>
          </section>
        </>
      )}
    </main>
  );
}
