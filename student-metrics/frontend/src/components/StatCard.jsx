import React from 'react';

export default function StatCard({ title, value, subtitle, badge }) {
  return (
    <div className="bg-white rounded-lg border border-line p-4">
      <p className="text-xs font-medium text-ink-secondary">{title}</p>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <h3 className="text-2xl font-semibold text-ink tabular-nums tracking-tight">{value}</h3>
        {badge && <span className="text-xs text-ink-secondary">{badge}</span>}
      </div>
      {subtitle && <p className="text-xs text-ink-secondary mt-1.5">{subtitle}</p>}
    </div>
  );
}
