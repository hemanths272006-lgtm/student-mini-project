import React, { useState, useMemo } from 'react';
import { Clock, MapPin, User, Coffee, Utensils, Pencil, Trash2, BookOpen } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Distinct deterministic color palettes keyed by VTU subject code
const SUBJECT_THEMES = {
  BCS501: {
    bg: 'bg-pink-50/90',
    border: 'border-pink-200',
    badge: 'bg-pink-600 text-white',
    title: 'text-rose-900',
  },
  BCS502: {
    bg: 'bg-sky-50/90',
    border: 'border-sky-200',
    badge: 'bg-sky-600 text-white',
    title: 'text-sky-900',
  },
  BCS503: {
    bg: 'bg-violet-50/90',
    border: 'border-violet-200',
    badge: 'bg-violet-600 text-white',
    title: 'text-violet-900',
  },
  BCSL504: {
    bg: 'bg-emerald-50/90',
    border: 'border-emerald-200',
    badge: 'bg-emerald-600 text-white',
    title: 'text-emerald-900',
  },
  BCS515X: {
    bg: 'bg-amber-50/90',
    border: 'border-amber-200',
    badge: 'bg-amber-600 text-white',
    title: 'text-amber-900',
  },
  BCS586: {
    bg: 'bg-indigo-50/90',
    border: 'border-indigo-200',
    badge: 'bg-indigo-600 text-white',
    title: 'text-indigo-900',
  },
  BRMK557: {
    bg: 'bg-teal-50/90',
    border: 'border-teal-200',
    badge: 'bg-teal-600 text-white',
    title: 'text-teal-900',
  },
  BCS508: {
    bg: 'bg-lime-50/90',
    border: 'border-lime-200',
    badge: 'bg-lime-700 text-white',
    title: 'text-lime-900',
  },
  BNSK559: {
    bg: 'bg-orange-50/90',
    border: 'border-orange-200',
    badge: 'bg-orange-600 text-white',
    title: 'text-orange-900',
  },
};

const getSubjectTheme = (code = '') => {
  const key = code.trim().toUpperCase();
  return (
    SUBJECT_THEMES[key] || {
      bg: 'bg-fuchsia-50/80',
      border: 'border-fuchsia-200',
      badge: 'bg-fuchsia-600 text-white',
      title: 'text-fuchsia-900',
    }
  );
};

/**
 * Clean College Timetable Matrix:
 * - Rows: Lecture periods + Break + Lunch Break
 * - Columns: Monday to Saturday
 * - Responsive desktop/tablet table + clean mobile day-tabs view
 */
export default function TimetableGrid({
  entries = [],
  showSectionBadge = false,
  editable = false,
  onEditSlot,
  onDeleteSlot,
}) {
  const [mobileDay, setMobileDay] = useState('Monday');

  // Extract ordered period rows (by period_number + time window)
  const periodRows = useMemo(() => {
    const map = new Map();
    entries.forEach((e) => {
      const pNum = e.period_number || 1;
      const key = `${String(pNum).padStart(2, '0')}_${e.start_time}_${e.end_time}_${e.slot_type}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          period_number: pNum,
          slot_type: e.slot_type || 'Lecture',
          start_time: e.start_time,
          end_time: e.end_time,
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => a.period_number - b.period_number || a.start_time.localeCompare(b.start_time)
    );
  }, [entries]);

  // Map day -> period_number -> slots (supports multiple slots if lecturer/multi-section)
  const lookup = useMemo(() => {
    const grid = {};
    DAYS.forEach((d) => {
      grid[d] = {};
    });
    entries.forEach((e) => {
      const d = e.day_of_week;
      if (!grid[d]) grid[d] = {};
      const p = e.period_number || 1;
      if (!grid[d][p]) grid[d][p] = [];
      grid[d][p].push(e);
    });
    return grid;
  }, [entries]);

  const lecturePeriodLabel = (pNum, slotType) => {
    if (slotType === 'Break') return 'Morning Break';
    if (slotType === 'Lunch') return 'Lunch Break';
    if (pNum <= 2) return `Period ${pNum}`;
    if (pNum === 4 || pNum === 5) return `Period ${pNum - 1}`;
    if (pNum >= 7) return `Period ${pNum - 2}`;
    return `Period ${pNum}`;
  };

  if (!entries.length) {
    return (
      <div className="bg-white rounded-2xl border border-pink-100 p-10 text-center text-slate-400">
        No timetable slots configured for the selected filter.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Subject Color Legend */}
      <div className="flex flex-wrap items-center gap-2 bg-white/90 px-4 py-3 rounded-2xl border border-pink-100 shadow-xs">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">
          Subject Codes:
        </span>
        {Object.entries(SUBJECT_THEMES).map(([code, theme]) => (
          <span
            key={code}
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${theme.bg} ${theme.border} ${theme.title}`}
          >
            {code}
          </span>
        ))}
      </div>

      {/* Desktop & Tablet Matrix (Monday to Saturday columns x Period rows) */}
      <div className="hidden md:block bg-white rounded-2xl border border-pink-100 shadow-sm overflow-x-auto">
        <table className="w-full border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-gradient-to-r from-pink-500 to-rose-500 text-white">
              <th className="py-3.5 px-4 text-left text-xs font-bold uppercase tracking-wider w-36 border-r border-pink-400/40">
                Period / Time
              </th>
              {DAYS.map((day) => (
                <th
                  key={day}
                  className="py-3.5 px-3 text-center text-xs font-bold uppercase tracking-wider border-r border-pink-400/40 last:border-r-0"
                >
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-pink-100">
            {periodRows.map((row) => {
              const isBreak = row.slot_type === 'Break' || row.slot_type === 'Lunch';
              if (isBreak) {
                const isLunch = row.slot_type === 'Lunch';
                return (
                  <tr
                    key={row.key}
                    className={
                      isLunch
                        ? 'bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50'
                        : 'bg-gradient-to-r from-pink-50/70 via-rose-50/50 to-pink-50/70'
                    }
                  >
                    <td className="py-2.5 px-4 border-r border-pink-100">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        {isLunch ? (
                          <Utensils className="w-3.5 h-3.5 text-amber-600" />
                        ) : (
                          <Coffee className="w-3.5 h-3.5 text-rose-500" />
                        )}
                        <span>{row.slot_type}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                        {row.start_time} - {row.end_time}
                      </p>
                    </td>
                    <td colSpan={6} className="py-2.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase px-4 py-1 rounded-full ${
                          isLunch
                            ? 'bg-amber-100/80 text-amber-800 border border-amber-200'
                            : 'bg-white text-rose-700 border border-pink-200'
                        }`}
                      >
                        {isLunch ? 'Midday Lunch Break' : 'Short Morning Recess Break'} (
                        {row.start_time} – {row.end_time})
                      </span>
                    </td>
                  </tr>
                );
              }

              return (
                <tr key={row.key} className="hover:bg-pink-50/20 transition-colors">
                  <td className="py-3 px-4 border-r border-pink-100 align-top bg-slate-50/60">
                    <div className="text-xs font-bold text-slate-800">
                      {lecturePeriodLabel(row.period_number, row.slot_type)}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1 font-medium">
                      <Clock className="w-3 h-3 text-pink-500 shrink-0" />
                      <span>
                        {row.start_time} - {row.end_time}
                      </span>
                    </div>
                  </td>

                  {DAYS.map((day) => {
                    const slots = (lookup[day]?.[row.period_number] || []).filter(
                      (s) => s.slot_type !== 'Break' && s.slot_type !== 'Lunch'
                    );
                    if (!slots.length) {
                      return (
                        <td
                          key={day}
                          className="p-2.5 border-r border-pink-100 last:border-r-0 text-center align-middle"
                        >
                          <span className="text-[11px] text-slate-300 font-medium italic">
                            Self Study / Free
                          </span>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={day}
                        className="p-2 border-r border-pink-100 last:border-r-0 align-top space-y-1.5"
                      >
                        {slots.map((slot) => {
                          const theme = getSubjectTheme(slot.subject_code);
                          return (
                            <div
                              key={slot.id}
                              className={`rounded-xl p-2.5 border ${theme.bg} ${theme.border} transition-all hover:shadow-sm group relative`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${theme.badge}`}
                                >
                                  {slot.subject_code || 'VTU'}
                                </span>
                                {showSectionBadge && slot.section && slot.section !== 'All' && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/90 text-slate-700 border border-slate-200">
                                    Sec {slot.section}
                                  </span>
                                )}
                                {slot.slot_type === 'Lab' && (
                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white text-emerald-700 border border-emerald-200">
                                    Lab
                                  </span>
                                )}
                              </div>

                              <p className={`text-xs font-bold leading-snug line-clamp-2 ${theme.title}`}>
                                {slot.subject_name}
                              </p>

                              {slot.lecturer_name && (
                                <div className="flex items-center gap-1 text-[11px] text-slate-600 mt-1.5">
                                  <User className="w-3 h-3 shrink-0 opacity-70" />
                                  <span className="truncate">{slot.lecturer_name}</span>
                                </div>
                              )}

                              <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500">
                                <span className="inline-flex items-center gap-1 font-medium">
                                  <MapPin className="w-3 h-3 shrink-0 opacity-70" />
                                  {slot.room_number}
                                </span>

                                {editable && (
                                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                      type="button"
                                      onClick={() => onEditSlot?.(slot)}
                                      className="p-1 rounded bg-white hover:bg-pink-50 text-slate-600 hover:text-rose-600 border border-slate-200"
                                      title="Edit slot"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteSlot?.(slot)}
                                      className="p-1 rounded bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200"
                                      title="Delete slot"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Responsive Day-Tabs View (<md) */}
      <div className="md:hidden space-y-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {DAYS.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setMobileDay(day)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                mobileDay === day
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                  : 'bg-white text-slate-600 border border-pink-100'
              }`}
            >
              {day.slice(0, 3)}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {periodRows.map((row) => {
            if (row.slot_type === 'Break' || row.slot_type === 'Lunch') {
              return (
                <div
                  key={row.key}
                  className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs font-semibold text-amber-800"
                >
                  <span>{row.slot_type}</span>
                  <span>
                    {row.start_time} - {row.end_time}
                  </span>
                </div>
              );
            }
            const slots = lookup[mobileDay]?.[row.period_number] || [];
            if (!slots.length) return null;
            return slots.map((slot) => {
              const theme = getSubjectTheme(slot.subject_code);
              return (
                <div
                  key={slot.id}
                  className={`p-4 rounded-2xl border ${theme.bg} ${theme.border} shadow-xs`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${theme.badge}`}>
                      {slot.subject_code || 'VTU'}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-pink-500" />
                      {slot.start_time} - {slot.end_time}
                    </span>
                  </div>
                  <h4 className={`text-sm font-bold ${theme.title}`}>{slot.subject_name}</h4>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {slot.lecturer_name || 'Faculty'}
                    </span>
                    <span className="flex items-center gap-1 font-medium">
                      <MapPin className="w-3.5 h-3.5" />
                      {slot.room_number}
                    </span>
                  </div>
                </div>
              );
            });
          })}
        </div>
      </div>
    </div>
  );
}
