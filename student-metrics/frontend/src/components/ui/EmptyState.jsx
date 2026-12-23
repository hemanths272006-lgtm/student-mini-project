import React from 'react';
import Button from './Button';

export function EmptyState({ message = 'No records match the current filters.', actionLabel, onAction }) {
  return (
    <div className="bg-white border border-line rounded-lg px-6 py-10 text-center">
      <p className="text-sm text-ink-secondary">{message}</p>
      {actionLabel && onAction && (
        <div className="mt-3">
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export function SkeletonRow({ cols = 5 }) {
  return (
    <tr className="h-11 border-b border-line last:border-b-0">
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="px-4 py-2.5">
          <div className="h-3.5 bg-line rounded w-4/5 opacity-70" />
        </td>
      ))}
    </tr>
  );
}

export function SkeletonTable({ rows = 6, cols = 5 }) {
  return (
    <div className="bg-white border border-line rounded-lg overflow-hidden">
      <div className="h-10 bg-surface-muted border-b border-line px-4 flex items-center gap-4">
        <div className="h-3 bg-line-strong rounded w-28" />
        <div className="h-3 bg-line-strong rounded w-20" />
      </div>
      <table className="w-full">
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <SkeletonRow key={i} cols={cols} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonPage() {
  return (
    <div className="space-y-5">
      <div className="h-16 bg-white border border-line rounded-lg p-4 flex items-center justify-between">
        <div className="h-4 bg-line rounded w-48" />
        <div className="h-4 bg-line rounded w-24" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 h-64 bg-white border border-line rounded-lg p-4 space-y-3">
          <div className="h-4 bg-line rounded w-40" />
          <div className="h-44 bg-surface-muted border border-line rounded" />
        </div>
        <div className="h-64 bg-white border border-line rounded-lg p-4 space-y-3">
          <div className="h-4 bg-line rounded w-32" />
          <div className="h-10 bg-surface-muted rounded" />
          <div className="h-10 bg-surface-muted rounded" />
          <div className="h-10 bg-surface-muted rounded" />
        </div>
      </div>
    </div>
  );
}
