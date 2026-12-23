import React from 'react';
import { ArrowUpDown, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

export function TableContainer({ children, className = '' }) {
  return (
    <div className={`bg-white border border-line rounded-lg overflow-hidden ${className}`}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export function Table({ children, className = '' }) {
  return <table className={`w-full text-left border-collapse ${className}`}>{children}</table>;
}

export function Thead({ children }) {
  return (
    <thead className="bg-surface-muted border-b border-line sticky top-0 z-10">
      {children}
    </thead>
  );
}

export function Th({
  children,
  align = 'left',
  sortable = false,
  sorted = null, // 'asc' | 'desc' | null
  onSort,
  className = '',
}) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

  if (!sortable) {
    return (
      <th
        scope="col"
        className={`h-10 px-4 text-xs font-semibold text-ink-secondary whitespace-nowrap ${alignClass} ${className}`}
      >
        {children}
      </th>
    );
  }

  return (
    <th scope="col" className={`h-10 px-4 text-xs font-semibold text-ink-secondary whitespace-nowrap ${alignClass} ${className}`}>
      <button
        type="button"
        onClick={onSort}
        className={`inline-flex items-center gap-1 hover:text-ink transition-colors duration-150 ${
          align === 'right' ? 'flex-row-reverse' : ''
        }`}
      >
        <span>{children}</span>
        {sorted === 'asc' ? (
          <ChevronUp className="w-3.5 h-3.5 text-brand" />
        ) : sorted === 'desc' ? (
          <ChevronDown className="w-3.5 h-3.5 text-brand" />
        ) : (
          <ArrowUpDown className="w-3 h-3 text-ink-muted" />
        )}
      </button>
    </th>
  );
}

export function Tbody({ children }) {
  return <tbody className="divide-y divide-line bg-white">{children}</tbody>;
}

export function Tr({ children, onClick, className = '' }) {
  return (
    <tr
      onClick={onClick}
      className={`h-11 transition-colors duration-150 hover:bg-surface-muted ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </tr>
  );
}

export function Td({ children, align = 'left', numeric = false, className = '' }) {
  const alignClass = align === 'right' || numeric ? 'text-right tabular-nums' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <td className={`px-4 py-2.5 text-sm text-ink align-middle ${alignClass} ${className}`}>
      {children}
    </td>
  );
}

export function Pagination({ page, totalPages, totalItems, pageSize, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="px-4 py-2.5 bg-surface-muted border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-secondary">
      <span>
        Showing {start}–{end} of {totalItems}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="h-8 px-2.5 inline-flex items-center gap-1 bg-white border border-line-strong rounded text-ink font-medium hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Previous
        </button>
        <span className="px-2 font-medium text-ink">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="h-8 px-2.5 inline-flex items-center gap-1 bg-white border border-line-strong rounded text-ink font-medium hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
