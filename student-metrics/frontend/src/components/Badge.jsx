import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export function CategoryBadge({ category, size = 'sm' }) {
  const baseClasses =
    size === 'lg'
      ? 'px-2.5 py-1 text-sub font-medium rounded-sm inline-flex items-center border whitespace-nowrap'
      : 'px-2 py-0.5 text-xs font-medium rounded-sm inline-flex items-center border whitespace-nowrap';

  switch (category) {
    case 'Fast Learner':
      return (
        <span className={`${baseClasses} bg-status-success-bg text-status-success border-status-success-border`}>
          Fast Learner
        </span>
      );
    case 'Average Learner':
      return (
        <span className={`${baseClasses} bg-status-warning-bg text-status-warning border-status-warning-border`}>
          Average Learner
        </span>
      );
    case 'Slow Learner':
      return (
        <span className={`${baseClasses} bg-status-danger-bg text-status-danger border-status-danger-border`}>
          Slow Learner
        </span>
      );
    default:
      return (
        <span className={`${baseClasses} bg-surface-muted text-ink-secondary border-line`}>
          {category || 'Unclassified'}
        </span>
      );
  }
}

export function TrendBadge({ trend, showLabel = true }) {
  switch (trend) {
    case 'Improving':
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-status-success bg-status-success-bg px-2 py-0.5 rounded-sm border border-status-success-border whitespace-nowrap">
          <TrendingUp className="w-3 h-3" />
          {showLabel && 'Improving'}
        </span>
      );
    case 'Declining':
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-status-danger bg-status-danger-bg px-2 py-0.5 rounded-sm border border-status-danger-border whitespace-nowrap">
          <TrendingDown className="w-3 h-3" />
          {showLabel && 'Declining'}
        </span>
      );
    case 'Consistent':
    default:
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary bg-surface-muted px-2 py-0.5 rounded-sm border border-line whitespace-nowrap">
          <Minus className="w-3 h-3" />
          {showLabel && 'Consistent'}
        </span>
      );
  }
}
