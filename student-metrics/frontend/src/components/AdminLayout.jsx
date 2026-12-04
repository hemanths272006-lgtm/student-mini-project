import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Layers,
  HelpCircle,
  FolderOpen,
  BarChart3,
  Settings,
  LogOut,
  ShieldCheck,
  School
} from 'lucide-react';

export const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: 'Student Management', icon: Users },
    { to: '/admin/lecturers', label: 'Lecturer Verification', icon: GraduationCap },
    { to: '/admin/sections', label: 'Section Management', icon: Layers },
    { to: '/admin/doubts', label: 'Doubt Moderation', icon: HelpCircle },
    { to: '/admin/materials', label: 'Academic Materials', icon: FolderOpen },
    { to: '/admin/analytics', label: 'Analytics & Trends', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings & Database', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-gradient-to-br from-white via-pink-50 to-pink-100 overflow-hidden font-sans">
      {/* White & Gradient Pink Sidebar */}
      <aside className="w-64 bg-gradient-to-b from-white via-white to-pink-50/95 text-slate-800 border-r border-pink-100 flex flex-col justify-between shrink-0 shadow-lg shadow-pink-500/5 z-20">
        <div>
          {/* Brand header */}
          <div className="p-5 border-b border-pink-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/25">
              <School className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm tracking-wide text-slate-900">Student Analysis</h2>
              <span className="text-[10px] font-semibold tracking-wider uppercase text-rose-600 bg-pink-50 px-2 py-0.5 rounded border border-pink-200">
                Admin Portal
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/25'
                        : 'text-slate-600 hover:text-rose-700 hover:bg-pink-50/80'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-pink-100 bg-white/60">
          <div className="flex items-center gap-3 mb-3">
            <img
              src={user?.picture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
              alt={user?.name}
              className="w-10 h-10 rounded-full border-2 border-pink-300 object-cover"
            />
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.name || 'Admin User'}</p>
              <div className="flex items-center gap-1 text-[11px] text-rose-600 font-medium">
                <ShieldCheck className="w-3 h-3" />
                <span>Super Administrator</span>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50/70 hover:bg-rose-100 border border-rose-200 rounded-lg transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-white/85 backdrop-blur-md border-b border-pink-100 flex items-center justify-between px-8 shadow-sm shrink-0">
          <div>
            <h1 className="text-base font-semibold text-slate-800">Autonomous Institute of Engineering & Technology</h1>
            <p className="text-xs text-slate-500">Autonomous College Academic Management System</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1 bg-pink-50 border border-pink-200 rounded-full text-xs font-medium text-rose-700">
              <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse"></span>
              Admin Session Active
            </div>
          </div>
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-gradient-to-br from-white via-pink-50/85 to-rose-100/90">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

