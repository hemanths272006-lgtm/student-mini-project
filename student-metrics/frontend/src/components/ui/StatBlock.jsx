import React from 'react';

export function StatRow({ children, className = '' }) {
  return (
    <div
      className={`bg-white border border-line rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-line ${className}`}
    >
      {children}
    </div>
  );
}

export function StatBlock({ label, value, delta, deltaTone = 'neutral', onClick, className = '' }) {
  const toneClass =
    deltaTone === 'success'
      ? 'text-status-success'
      : deltaTone === 'warning'
      ? 'text-status-warning'
      : deltaTone === 'danger'
      ? 'text-status-danger'
      : deltaTone === 'brand'
      ? 'text-brand'
      : 'text-ink-secondary';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`px-5 py-4 text-left transition-colors duration-150 ${
        onClick ? 'hover:bg-surface-muted cursor-pointer' : ''
      } ${className}`}
    >
      <div className="text-xs font-medium text-ink-secondary">{label}</div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold text-ink tabular-nums tracking-tight">{value}</span>
        {delta && <span className={`text-xs font-medium ${toneClass}`}>{delta}</span>}
      </div>
    </Tag>
  );
}

export default StatBlock;
