import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, LayoutDashboard, Settings } from 'lucide-react';

export default function ProfileDropdown({ user, roleLabel, onLogout, homePath, settingsPath }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="h-9 flex items-center gap-2 pl-2 pr-2.5 rounded bg-white border border-line-strong hover:bg-surface-muted transition-colors duration-150"
      >
        {user?.picture ? (
          <img
            src={user.picture}
            alt={user?.name || 'Profile'}
            className="w-6 h-6 rounded-full border border-line object-cover"
          />
        ) : (
          <div className="w-6 h-6 rounded-full bg-brand-tint text-brand border border-brand-border flex items-center justify-center text-xs font-semibold">
            {initials}
          </div>
        )}
        <div className="hidden sm:block text-left">
          <p className="text-sub font-medium text-ink leading-none max-w-[130px] truncate">
            {user?.name || 'User'}
          </p>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-ink-secondary transition-transform duration-150 ${
            open ? 'rotate-180 text-brand' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-60 bg-white rounded-lg border border-line shadow-popover overflow-hidden z-50"
        >
          <div className="p-3 bg-surface-muted border-b border-line">
            <p className="text-sm font-semibold text-ink truncate">{user?.name || 'User'}</p>
            <p className="text-xs text-ink-secondary truncate">{user?.email}</p>
            <span className="mt-1.5 inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-sm bg-brand-tint text-brand border border-brand-border">
              {roleLabel}
            </span>
          </div>

          <div className="p-1.5 space-y-0.5">
            {homePath && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  navigate(homePath);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-sub font-medium text-ink hover:bg-surface-muted rounded transition-colors duration-150 text-left"
              >
                <LayoutDashboard className="w-4 h-4 text-ink-secondary" />
                <span>Portal overview</span>
              </button>
            )}
            {settingsPath && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  navigate(settingsPath);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-sub font-medium text-ink hover:bg-surface-muted rounded transition-colors duration-150 text-left"
              >
                <Settings className="w-4 h-4 text-ink-secondary" />
                <span>Settings & database</span>
              </button>
            )}
          </div>

          <div className="p-1.5 border-t border-line">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout?.();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 text-sub font-medium text-status-danger hover:bg-status-danger-bg rounded transition-colors duration-150 text-left"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
