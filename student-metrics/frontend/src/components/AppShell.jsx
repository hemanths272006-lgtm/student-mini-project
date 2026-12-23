import React, { useState, useEffect, useMemo, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, LogOut, ChevronRight } from 'lucide-react';
import { LogoWordmark } from './ui/LogoWordmark';
import ProfileDropdown from './ProfileDropdown';

export default function AppShell({
  portalName,
  portalTag,
  navLinks = [],
  user,
  roleLabel,
  onLogout,
  homePath,
  settingsPath,
  searchPlaceholder = 'Jump to page...',
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef(null);

  const activeNav = useMemo(() => {
    const exact = navLinks.find((item) => item.to === location.pathname);
    if (exact) return exact;
    const prefix = navLinks
      .filter((item) => !item.end && location.pathname.startsWith(item.to))
      .sort((a, b) => b.to.length - a.to.length)[0];
    return prefix || navLinks[0] || { label: portalName };
  }, [navLinks, location.pathname, portalName]);

  useEffect(() => {
    if (activeNav?.label) {
      document.title = `${activeNav.label} — StudentMetrics`;
    }
  }, [activeNav]);

  const matchingNavs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return navLinks.filter((item) => item.label.toLowerCase().includes(q));
  }, [navLinks, searchQuery]);

  useEffect(() => {
    const onOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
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
    <div className="flex h-screen bg-app text-ink overflow-hidden font-sans">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ink/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed 240px Institutional Left Sidebar */}
      <aside
        aria-label={`${portalName} Navigation`}
        className={`sidebar-container fixed inset-y-0 left-0 lg:static w-60 bg-white border-r border-line flex flex-col justify-between shrink-0 z-40 transition-transform duration-150 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-14 px-4 border-b border-line flex items-center justify-between gap-2 shrink-0">
            <LogoWordmark subtitle={portalTag} size={24} />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors duration-150"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="py-3 px-2 space-y-0.5 overflow-y-auto flex-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 text-sub font-medium rounded transition-colors duration-150 border-l-2 ${
                      isActive
                        ? 'bg-brand-tint text-brand border-brand'
                        : 'border-transparent text-ink-secondary hover:text-ink hover:bg-surface-muted'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-line bg-white">
          <div className="flex items-center gap-2.5 mb-2.5 px-1">
            {user?.picture ? (
              <img
                src={user.picture}
                alt={user?.name || 'User avatar'}
                className="w-8 h-8 rounded-full border border-line object-cover shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-tint text-brand border border-brand-border flex items-center justify-center text-xs font-semibold shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sub font-medium text-ink truncate">{user?.name || 'Account'}</p>
              <p className="text-xs text-ink-secondary truncate">{roleLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full h-8 flex items-center justify-center gap-1.5 px-3 text-xs font-medium text-ink-secondary hover:text-status-danger bg-surface-muted hover:bg-status-danger-bg border border-line hover:border-status-danger-border rounded transition-colors duration-150"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* 56px Top Bar */}
        <header className="h-14 bg-white border-b border-line flex items-center justify-between gap-4 px-4 sm:px-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors duration-150"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1 text-xs text-ink-secondary">
                <span>{portalName}</span>
                <ChevronRight className="w-3 h-3 text-ink-muted" />
                <span className="text-ink font-medium truncate">{activeNav?.label}</span>
              </div>
              <h1 className="text-base font-semibold text-ink truncate sm:leading-tight">
                {activeNav?.label || portalName}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Quick Portal Navigation Search */}
            <div ref={searchRef} className="relative hidden md:block w-56 lg:w-64">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={searchPlaceholder}
                aria-label="Search portal pages"
                className="w-full h-9 pl-8 pr-3 text-sub bg-surface-muted border border-line rounded text-ink placeholder:text-ink-muted focus:bg-white focus:border-brand transition-colors duration-150"
              />
              {searchFocused && matchingNavs.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-line rounded-lg shadow-popover py-1 z-50">
                  {matchingNavs.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.to}
                        type="button"
                        onClick={() => {
                          navigate(item.to);
                          setSearchQuery('');
                          setSearchFocused(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-sub text-ink hover:bg-brand-tint hover:text-brand text-left transition-colors duration-150"
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <ProfileDropdown
              user={user}
              roleLabel={roleLabel}
              onLogout={onLogout}
              homePath={homePath}
              settingsPath={settingsPath}
            />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-app p-4 sm:p-6">
          <div className="max-w-[1440px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
