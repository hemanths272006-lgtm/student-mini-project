import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock, BookOpen, Layers } from 'lucide-react';
import { LecturerService } from '../../services/api';
import TimetableGrid from '../../components/TimetableGrid';
import CustomSelect from '../../components/CustomSelect';

export const LecturerTimetable = () => {
  const [data, setData] = useState({ lecturer_name: '', entries: [] });
  const [sectionFilter, setSectionFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await LecturerService.getTimetable();
        setData(res);
      } catch (err) {
        console.error(err);
        setError('Unable to load your teaching timetable.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const sectionsAvailable = Array.from(
    new Set(data.entries.map((e) => e.section).filter((s) => s && s !== 'All'))
  ).sort();

  const filteredEntries = data.entries.filter((e) => {
    if (e.slot_type === 'Break' || e.slot_type === 'Lunch') return true;
    return sectionFilter === 'All' || e.section === sectionFilter;
  });

  const teachingCount = filteredEntries.filter(
    (e) => e.slot_type !== 'Break' && e.slot_type !== 'Lunch'
  ).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              My Assigned Teaching Timetable
            </h1>
            <p className="text-sm text-slate-500">
              {data.lecturer_name} • Monday to Saturday Assigned Classes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48">
            <CustomSelect
              value={sectionFilter}
              onChange={setSectionFilter}
              icon={Layers}
              options={[
                { value: 'All', label: 'All Assigned Sections' },
                ...sectionsAvailable.map((s) => ({ value: s, label: `Section ${s}` })),
              ]}
            />
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-pink-50 border border-pink-200 text-xs font-bold text-rose-700 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-pink-500" />
            <span>{teachingCount} Teaching Periods</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <TimetableGrid entries={filteredEntries} showSectionBadge />
    </div>
  );
};
