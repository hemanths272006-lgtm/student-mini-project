import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users2, FileCheck2, FileSpreadsheet,
  BookOpen, ClipboardCheck, CalendarDays, ClipboardList
} from 'lucide-react';
import AppShell from './AppShell';

export const LecturerLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/lecturer', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/lecturer/attendance', label: 'Attendance', icon: ClipboardList },
    { to: '/lecturer/timetable', label: 'My Timetable', icon: CalendarDays },
    { to: '/lecturer/tests', label: 'Online Tests', icon: ClipboardCheck },
    { to: '/lecturer/materials', label: 'Study Materials', icon: BookOpen },
    { to: '/lecturer/proofs', label: 'Study Proofs', icon: FileCheck2 },
    { to: '/lecturer/classification', label: 'Learner Analytics', icon: Users2 },
    { to: '/lecturer/marks', label: 'Marks Entry', icon: FileSpreadsheet },
  ];

  return (
    <AppShell
      portalName="Lecturer Portal"
      portalTag="Faculty Desk"
      navLinks={navLinks}
      user={user}
      roleLabel="Faculty Lecturer"
      onLogout={handleLogout}
      homePath="/lecturer"
      searchPlaceholder="Jump to tool..."
    />
  );
};

export default LecturerLayout;
