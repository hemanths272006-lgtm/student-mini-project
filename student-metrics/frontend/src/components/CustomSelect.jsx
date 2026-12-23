import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check, Search, Loader2, AlertCircle, X } from 'lucide-react';

export default function CustomSelect({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option...',
  icon: TriggerIcon,
  searchable,
  searchPlaceholder = 'Filter options...',
  disabled = false,
  loading = false,
  error = '',
  clearable = false,
  size = 'md',
  className = '',
  menuClassName = '',
  id,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const normalizedOptions = useMemo(
    () =>
      (options || []).map((opt) =>
        typeof opt === 'string' || typeof opt === 'number'
          ? { value: opt, label: String(opt) }
          : opt
      ),
    [options]
  );

  const showSearch = searchable !== undefined ? searchable : normalizedOptions.length > 6;

  const filteredOptions = useMemo(() => {
    if (!query.trim()) return normalizedOptions;
    const q = query.trim().toLowerCase();
    return normalizedOptions.filter(
      (opt) =>
        String(opt.label || '').toLowerCase().includes(q) ||
        String(opt.sublabel || '').toLowerCase().includes(q) ||
        String(opt.badge || '').toLowerCase().includes(q) ||
        String(opt.value || '').toLowerCase().includes(q)
    );
  }, [normalizedOptions, query]);

  const selectedOption = useMemo(
    () => normalizedOptions.find((opt) => String(opt.value) === String(value)),
    [normalizedOptions, value]
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) {
      const idx = filteredOptions.findIndex((o) => String(o.value) === String(value));
      setActiveIndex(idx >= 0 ? idx : 0);
      if (showSearch) {
        setTimeout(() => searchInputRef.current?.focus(), 20);
      }
    } else {
      setQuery('');
    }
  }, [open, showSearch, filteredOptions, value]);

  const handleSelect = (opt) => {
    if (disabled) return;
    onChange?.(opt.value, opt);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(1, filteredOptions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        (prev - 1 + Math.max(1, filteredOptions.length)) % Math.max(1, filteredOptions.length)
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[activeIndex]) {
        handleSelect(filteredOptions[activeIndex]);
      }
    }
  };

  const heightStyles = size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-sm';

  return (
    <div ref={containerRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      {label && (
        <label htmlFor={id} className="block text-sub font-medium text-ink mb-1">
          {label}
        </label>
      )}

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 bg-white border rounded transition-colors duration-150 text-left ${heightStyles} ${
          error
            ? 'border-status-danger'
            : open
            ? 'border-brand'
            : 'border-line-strong hover:border-ink-muted'
        } ${disabled ? 'opacity-60 cursor-not-allowed bg-surface-muted' : 'cursor-pointer'}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {loading ? (
            <Loader2 className="w-4 h-4 text-brand animate-spin shrink-0" />
          ) : (
            TriggerIcon && <TriggerIcon className="w-4 h-4 text-ink-secondary shrink-0" />
          )}
          <span className={`truncate ${selectedOption ? 'text-ink font-medium' : 'text-ink-muted'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.badge && (
            <span className="shrink-0 text-xs font-medium px-1.5 py-0.5 rounded-sm bg-brand-tint text-brand border border-brand-border">
              {selectedOption.badge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {clearable && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.('');
              }}
              className="p-0.5 rounded hover:bg-surface-muted text-ink-muted hover:text-ink"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-ink-secondary transition-transform duration-150 ${
              open ? 'rotate-180 text-brand' : ''
            }`}
          />
        </div>
      </button>

      {error && (
        <p className="mt-1 flex items-center gap-1 text-xs text-status-danger">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {error}
        </p>
      )}

      {open && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 mt-1 z-50 bg-white rounded-lg border border-line shadow-popover overflow-hidden ${menuClassName}`}
        >
          {showSearch && (
            <div className="p-2 border-b border-line bg-surface-muted">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full h-8 pl-8 pr-2.5 text-xs bg-white border border-line-strong rounded text-ink placeholder:text-ink-muted focus:border-brand"
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto p-1 space-y-0.5">
            {loading ? (
              <div className="py-5 flex items-center justify-center gap-2 text-xs text-ink-secondary">
                <Loader2 className="w-4 h-4 animate-spin text-brand" />
                <span>Loading options...</span>
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="py-5 text-center text-xs text-ink-secondary">
                No matching options found
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value);
                const isActive = idx === activeIndex;
                const OptIcon = opt.icon;

                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-left transition-colors duration-150 text-sm ${
                      isSelected
                        ? 'bg-brand-tint text-brand font-medium'
                        : isActive
                        ? 'bg-surface-muted text-ink'
                        : 'text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {OptIcon && (
                        <OptIcon
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-brand' : 'text-ink-secondary'
                          }`}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="truncate leading-snug">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="text-xs text-ink-secondary truncate">{opt.sublabel}</div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span
                          className={`text-xs font-medium px-1.5 py-0.5 rounded-sm border ${
                            isSelected
                              ? 'bg-white text-brand border-brand-border'
                              : 'bg-surface-muted text-ink-secondary border-line'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-brand shrink-0" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
