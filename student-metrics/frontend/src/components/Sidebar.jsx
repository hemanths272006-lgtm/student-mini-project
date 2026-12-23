import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, LineChart, FileText, Settings, X } from 'lucide-react';
import { LogoWordmark } from './ui/LogoWordmark';

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Students', path: '/students', icon: Users },
  { name: 'Analytics', path: '/analytics', icon: LineChart },
  { name: 'Reports', path: '/reports', icon: FileText },
  { name: 'Settings', path: '/settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-ink/40 z-40 lg:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-60 bg-white text-ink flex flex-col transition-transform duration-150 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } border-r border-line`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-line">
          <LogoWordmark subtitle="Academic Portal" size={24} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded text-ink-secondary hover:text-ink hover:bg-surface-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 text-sub font-medium rounded border-l-2 transition-colors duration-150 ${
                    isActive
                      ? 'bg-brand-tint text-brand border-brand'
                      : 'border-transparent text-ink-secondary hover:text-ink hover:bg-surface-muted'
                  }`
                }
                end={item.path === '/'}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
