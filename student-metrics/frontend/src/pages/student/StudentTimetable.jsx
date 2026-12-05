import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock, BookOpen } from 'lucide-react';
import { StudentPortalService } from '../../services/api';
import TimetableGrid from '../../components/TimetableGrid';

export const StudentTimetable = () => {
  const [data, setData] = useState({ section: 'A', entries: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await StudentPortalService.getTimetable();
        setData(res);
      } catch (err) {
        console.error(err);
        setError('Unable to load class timetable.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const totalClasses = data.entries.filter(
    (e) => e.slot_type !== 'Break' && e.slot_type !== 'Lunch'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Section {data.section} — Weekly Class Timetable
            </h1>
            <p className="text-sm text-slate-500">
              VTU V Semester B.E. CSE • Monday to Saturday Period Schedule
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-pink-50 border border-pink-200 text-xs font-bold text-rose-700 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-pink-500" />
            <span>09:00 AM – 03:35 PM</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white border border-pink-200 text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-pink-500" />
            <span>{totalClasses} Weekly Sessions</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <TimetableGrid entries={data.entries} />
    </div>
  );
};
