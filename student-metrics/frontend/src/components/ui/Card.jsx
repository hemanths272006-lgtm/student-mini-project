import React from 'react';

export function Card({ className = '', children, ...props }) {
  return (
    <div className={`bg-white border border-line rounded-lg ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`px-5 py-3.5 border-b border-line flex items-center justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-ink truncate">{title}</h3>
        {subtitle && <p className="text-xs text-ink-secondary mt-0.5 truncate">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ className = '', children }) {
  return <div className={`p-4 sm:p-5 ${className}`}>{children}</div>;
}

export default Card;
