import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check, Search, Loader2, AlertCircle, X } from 'lucide-react';

/**
 * Professional custom accessible dropdown component (replaces native browser <select>).
 * Supports icons, sublabels/badges, keyboard navigation, search filtering,
 * loading/empty/error states, and smooth white + pink-accented transitions.
 */
export default function CustomSelect({
  label,
  value,
  onChange,
  options = [], // Array of { value, label, sublabel?, badge?, icon?: Component } or strings
  placeholder = 'Select an option...',
  icon: TriggerIcon,
  searchable,
  searchPlaceholder = 'Filter options...',
  disabled = false,
  loading = false,
  error = '',
  clearable = false,
  size = 'md', // 'sm' | 'md'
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
  }, [open, showSearch]);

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

  const sizeStyles =
    size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-3.5 py-2.5 text-sm rounded-xl';

  return (
    <div ref={containerRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-slate-600 mb-1.5 tracking-wide"
        >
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
        className={`w-full flex items-center justify-between gap-2 bg-white border transition-all duration-150 text-left ${sizeStyles} ${
          error
            ? 'border-rose-400 ring-2 ring-rose-100'
            : open
            ? 'border-pink-400 ring-2 ring-pink-500/20 shadow-md shadow-pink-500/10'
            : 'border-pink-200/80 hover:border-pink-300 shadow-xs'
        } ${disabled ? 'opacity-60 cursor-not-allowed bg-slate-50' : 'cursor-pointer'}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {loading ? (
            <Loader2 className="w-4 h-4 text-pink-500 animate-spin shrink-0" />
          ) : (
            TriggerIcon && <TriggerIcon className="w-4 h-4 text-pink-500 shrink-0" />
          )}
          <span
            className={`truncate font-medium ${
              selectedOption ? 'text-slate-800' : 'text-slate-400'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.badge && (
            <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-pink-50 text-rose-600 border border-pink-200">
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
              className="p-0.5 rounded hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
              open ? 'rotate-180 text-pink-600' : ''
            }`}
          />
        </div>
      </button>

      {error && (
        <p className="mt-1 flex items-center gap-1 text-xs text-rose-600 font-medium">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {error}
        </p>
      )}

      {open && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 mt-1.5 z-50 bg-white rounded-2xl border border-pink-100 shadow-2xl shadow-pink-500/15 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150 ${menuClassName}`}
        >
          {showSearch && (
            <div className="p-2 border-b border-pink-100 bg-pink-50/40">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-pink-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-pink-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400/40 text-slate-700 placeholder:text-slate-400"
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {loading ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-pink-500" />
                <span>Loading options...</span>
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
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
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-all text-sm ${
                      isSelected
                        ? 'bg-gradient-to-r from-pink-50 to-rose-50 text-rose-700 font-semibold border border-pink-200/80'
                        : isActive
                        ? 'bg-pink-50/60 text-slate-800'
                        : 'text-slate-700 hover:bg-pink-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {OptIcon && (
                        <OptIcon
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-rose-600' : 'text-slate-400'
                          }`}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="truncate leading-snug">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="text-[11px] text-slate-400 truncate">
                            {opt.sublabel}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${
                            isSelected
                              ? 'bg-white text-rose-600 border-pink-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-rose-600 shrink-0" />}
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
