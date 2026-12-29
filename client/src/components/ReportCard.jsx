import { CalendarDays } from 'lucide-react';
import { formatAverage } from '../utils/glucose.js';

export function ReportCard({ title, report }) {
  const summary = report?.summary;
  const hasData = summary && summary.count > 0;

  return (
    <article className="card">
      <div className="card-header" style={{ marginBottom: 8 }}>
        <div>
          <h2 className="card-title">{title}</h2>
          <p className="card-subtitle">{report?.range?.label || '—'}</p>
        </div>
      </div>

      {!hasData ? (
        <div className="empty-state" style={{ padding: '20px 10px' }}>
          <div className="empty-state-icon" aria-hidden="true">
            <CalendarDays size={18} />
          </div>
          <h3>No readings recorded</h3>
          <p>Log readings during this period to see your stats.</p>
        </div>
      ) : (
        <div className="report-metrics">
          <div className="metric-box">
            <div className="metric-label">Average</div>
            <div className="metric-value">
              {formatAverage(summary.average)}
              <span className="stat-unit">mg/dl</span>
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">Readings</div>
            <div className="metric-value">{summary.count}</div>
          </div>
          <div className="metric-box">
            <div className="metric-label">Highest</div>
            <div className="metric-value">
              {summary.highest}
              <span className="stat-unit">mg/dl</span>
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">Lowest</div>
            <div className="metric-value">
              {summary.lowest}
              <span className="stat-unit">mg/dl</span>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
