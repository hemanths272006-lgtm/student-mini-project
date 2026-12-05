import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, LayoutDashboard, Settings, ShieldCheck, GraduationCap, UserCheck } from 'lucide-react';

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

  const RoleIcon = user?.role === 'admin' ? ShieldCheck : user?.role === 'lecturer' ? UserCheck : GraduationCap;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-white border border-pink-200/80 hover:border-pink-300 shadow-xs transition-all cursor-pointer"
      >
        <img
          src={user?.picture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
          alt={user?.name}
          className="w-7 h-7 rounded-full border border-pink-300 object-cover"
        />
        <div className="hidden sm:block text-left">
          <p className="text-xs font-bold text-slate-800 leading-tight max-w-[130px] truncate">
            {user?.name || 'User'}
          </p>
          <p className="text-[10px] text-rose-600 font-medium leading-tight">{roleLabel}</p>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${open ? 'rotate-180 text-rose-600' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-pink-100 shadow-2xl shadow-pink-500/15 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="p-3.5 bg-gradient-to-r from-pink-50 to-rose-50/80 border-b border-pink-100">
            <div className="flex items-center gap-2.5">
              <img
                src={user?.picture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                alt={user?.name}
                className="w-9 h-9 rounded-full border-2 border-pink-300 object-cover"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>
            </div>
            <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-rose-600 border border-pink-200">
              <RoleIcon className="w-3 h-3" />
              <span>{roleLabel}</span>
            </div>
          </div>

          <div className="p-1.5 space-y-0.5">
            {homePath && (
              <button
                type="button"
                onClick={() => { setOpen(false); navigate(homePath); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-pink-50 hover:text-rose-700 rounded-xl transition-colors text-left"
              >
                <LayoutDashboard className="w-4 h-4 text-pink-500" />
                <span>Portal Overview</span>
              </button>
            )}
            {settingsPath && (
              <button
                type="button"
                onClick={() => { setOpen(false); navigate(settingsPath); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-pink-50 hover:text-rose-700 rounded-xl transition-colors text-left"
              >
                <Settings className="w-4 h-4 text-pink-500" />
                <span>Account & Database Settings</span>
              </button>
            )}
            <div className="my-1 border-t border-pink-100" />
            <button
              type="button"
              onClick={() => { setOpen(false); onLogout?.(); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors text-left"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out Safely</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
