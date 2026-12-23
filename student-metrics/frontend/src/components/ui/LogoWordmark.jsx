import React from 'react';

export function LogoMark({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="6" fill="#1F4E8C" />
      <rect x="7" y="17" width="4" height="8" rx="1" fill="#FFFFFF" />
      <rect x="14" y="12" width="4" height="13" rx="1" fill="#FFFFFF" />
      <rect x="21" y="7" width="4" height="18" rx="1" fill="#FFFFFF" />
    </svg>
  );
}

export function LogoWordmark({ subtitle, size = 24 }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <LogoMark size={size} />
      <div className="min-w-0 leading-tight">
        <div className="text-sm font-semibold text-ink tracking-tight truncate">
          StudentMetrics
        </div>
        {subtitle && (
          <div className="text-xs text-ink-secondary truncate">{subtitle}</div>
        )}
      </div>
    </div>
  );
}

export default LogoWordmark;
