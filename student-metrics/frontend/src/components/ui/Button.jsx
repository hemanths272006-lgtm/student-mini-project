import React from 'react';

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-hover border border-transparent',
  secondary: 'bg-white text-ink border border-line-strong hover:bg-surface-muted',
  ghost: 'bg-transparent text-ink-secondary border border-transparent hover:bg-surface-muted hover:text-ink',
  danger: 'bg-status-danger text-white border border-transparent hover:bg-[#991B1B]',
};

const SIZES = {
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-9 px-3.5 text-sub',
  lg: 'h-10 px-4 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 font-medium rounded transition-colors duration-150 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
