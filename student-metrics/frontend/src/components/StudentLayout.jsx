import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, ClipboardList, UploadCloud, BookOpenCheck, FileArchive,
  CalendarDays, Award, UserCheck
} from 'lucide-react';
import AppShell from './AppShell';

export const StudentLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/attendance', label: 'Attendance', icon: UserCheck },
    { to: '/student/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/student/tests', label: 'Online Tests', icon: ClipboardList },
    { to: '/student/materials', label: 'Study Materials', icon: BookOpenCheck },
    { to: '/student/proofs', label: 'Study Proofs', icon: UploadCloud },
    { to: '/student/question-papers', label: 'Question Papers', icon: FileArchive },
    { to: '/student/report-card', label: 'Report Card', icon: Award },
  ];

  return (
    <AppShell
      portalName="Student Portal"
      portalTag="Student Desk"
      navLinks={navLinks}
      user={user}
      roleLabel="Student"
      onLogout={handleLogout}
      homePath="/student"
      searchPlaceholder="Jump to page..."
    />
  );
};

export default StudentLayout;
