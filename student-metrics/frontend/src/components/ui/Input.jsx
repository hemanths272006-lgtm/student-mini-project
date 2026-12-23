import React from 'react';

export function Input({
  label,
  id,
  helper,
  error,
  className = '',
  inputClassName = '',
  rightElement,
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);

  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-sub font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          className={`w-full h-9 px-3 text-sm text-ink bg-white border rounded transition-colors duration-150 placeholder:text-ink-muted ${
            error
              ? 'border-status-danger focus:border-status-danger'
              : 'border-line-strong hover:border-ink-muted focus:border-brand'
          } ${rightElement ? 'pr-9' : ''} ${inputClassName}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightElement}
          </div>
        )}
      </div>
      {error ? (
        <p className="text-xs text-status-danger">{error}</p>
      ) : helper ? (
        <p className="text-xs text-ink-secondary">{helper}</p>
      ) : null}
    </div>
  );
}

export function Textarea({
  label,
  id,
  helper,
  error,
  className = '',
  textareaClassName = '',
  rows = 3,
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);

  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-sub font-medium text-ink">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={`w-full px-3 py-2 text-sm text-ink bg-white border rounded transition-colors duration-150 placeholder:text-ink-muted ${
          error
            ? 'border-status-danger focus:border-status-danger'
            : 'border-line-strong hover:border-ink-muted focus:border-brand'
        } ${textareaClassName}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-status-danger">{error}</p>
      ) : helper ? (
        <p className="text-xs text-ink-secondary">{helper}</p>
      ) : null}
    </div>
  );
}

export default Input;
