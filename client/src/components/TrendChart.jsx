import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

export function TrendChart({ series = [], rangeLabel = '' }) {
  if (!series || series.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '48px 16px' }}>
        <div className="empty-state-icon" aria-hidden="true">
          <TrendingUp size={20} />
        </div>
        <h3>No trend data yet</h3>
        <p>
          {rangeLabel
            ? `No readings recorded for ${rangeLabel}.`
            : 'Add readings to visualize your glucose trend.'}
        </p>
      </div>
    );
  }

  return (
    <div className="chart-container" role="img" aria-label={`Glucose trend chart for ${rangeLabel}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series} margin={{ top: 10, right: 18, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8ec" />
          <XAxis
            dataKey="label"
            tick={{ fill: '#5b6f7b', fontSize: 12 }}
            tickLine={false}
          />
          <YAxis
            domain={['dataMin - 15', 'dataMax + 15']}
            tick={{ fill: '#5b6f7b', fontSize: 12 }}
            tickLine={false}
            unit=""
          />
          <Tooltip
            contentStyle={{
              borderRadius: 10,
              border: '1px solid #e2e8ec',
              boxShadow: '0 6px 18px rgba(19,34,43,0.08)',
              fontSize: 13,
            }}
            formatter={(val, name) => [`${val} mg/dl`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine y={140} stroke="#067647" strokeDasharray="4 4" strokeOpacity={0.5} />
          <Line
            type="monotone"
            dataKey="average"
            name="Daily avg"
            stroke="#0f766e"
            strokeWidth={2.5}
            dot={{ r: 3.5 }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="highest"
            name="Highest"
            stroke="#b54708"
            strokeWidth={1.6}
            strokeDasharray="4 3"
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="lowest"
            name="Lowest"
            stroke="#175cd3"
            strokeWidth={1.6}
            strokeDasharray="4 3"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
