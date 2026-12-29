import { ChevronLeft, ChevronRight, Droplets, Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate, getGlucoseLevel } from '../utils/glucose.js';

export function ReadingsTable({
  readings,
  loading,
  pagination,
  onPageChange,
  onEdit,
  onDelete,
  deletingId,
}) {
  if (loading) {
    return <div className="loading-screen" style={{ minHeight: 200 }}>Loading readings...</div>;
  }

  if (!readings || readings.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">
          <Droplets size={20} />
        </div>
        <h3>No readings yet</h3>
        <p>Add your first blood glucose reading using the form on the left.</p>
      </div>
    );
  }

  return (
    <>
      <div className="table-wrap">
        <table className="readings-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Time slot</th>
              <th>Glucose</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {readings.map((reading) => {
              const level = getGlucoseLevel(reading.value);
              return (
                <tr key={reading.id}>
                  <td>{formatDisplayDate(reading.date)}</td>
                  <td>
                    <span className="slot-badge">{reading.slotLabel}</span>
                  </td>
                  <td className="value-cell">
                    {reading.value} <span className="stat-unit">mg/dl</span>
                  </td>
                  <td>
                    <span className={`level-badge ${level.className}`}>
                      {level.label}
                    </span>
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onEdit(reading)}
                        aria-label={`Edit ${reading.slotLabel} reading on ${reading.date}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => onDelete(reading)}
                        disabled={deletingId === reading.id}
                        aria-label={`Delete ${reading.slotLabel} reading on ${reading.date}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="pagination">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} readings)
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!pagination.hasPrevPage}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              <ChevronLeft size={15} />
              Prev
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!pagination.hasNextPage}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
