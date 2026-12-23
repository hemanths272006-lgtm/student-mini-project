import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, GraduationCap, Layers, FolderOpen,
  BarChart3, Settings, CalendarDays, UserCheck
} from 'lucide-react';
import AppShell from './AppShell';

export const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/lecturers', label: 'Lecturers', icon: GraduationCap },
    { to: '/admin/sections', label: 'Sections', icon: Layers },
    { to: '/admin/attendance', label: 'Attendance', icon: UserCheck },
    { to: '/admin/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/admin/materials', label: 'Study Materials', icon: FolderOpen },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <AppShell
      portalName="Admin Portal"
      portalTag="Administration"
      navLinks={navLinks}
      user={user}
      roleLabel="Primary Admin"
      onLogout={handleLogout}
      homePath="/admin"
      settingsPath="/admin/settings"
      searchPlaceholder="Jump to section..."
    />
  );
};

export default AdminLayout;
