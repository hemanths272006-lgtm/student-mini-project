import React, { useState, useMemo } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Consistent muted flat institutional tints per VTU subject code
const SUBJECT_THEMES = {
  BCS501: { bg: 'bg-[#EFF6FF]', border: 'border-[#BFDBFE]', code: 'text-[#1E40AF]', title: 'text-ink' },
  BCS502: { bg: 'bg-[#F0FDFA]', border: 'border-[#99F6E4]', code: 'text-[#0F766E]', title: 'text-ink' },
  BCS503: { bg: 'bg-[#F5F3FF]', border: 'border-[#DDD6FE]', code: 'text-[#5B21B6]', title: 'text-ink' },
  BCSL504: { bg: 'bg-[#ECFDF5]', border: 'border-[#A7F3D0]', code: 'text-[#047857]', title: 'text-ink' },
  BCS515X: { bg: 'bg-[#FFFBEB]', border: 'border-[#FDE68A]', code: 'text-[#B45309]', title: 'text-ink' },
  BCS586: { bg: 'bg-[#EEF2FF]', border: 'border-[#C7D2FE]', code: 'text-[#3730A3]', title: 'text-ink' },
  BRMK557: { bg: 'bg-[#F0F9FF]', border: 'border-[#BAE6FD]', code: 'text-[#0369A1]', title: 'text-ink' },
  BCS508: { bg: 'bg-[#F7FEE7]', border: 'border-[#D9F99D]', code: 'text-[#3F6212]', title: 'text-ink' },
  BNSK559: { bg: 'bg-[#FFF7ED]', border: 'border-[#FED7AA]', code: 'text-[#C2410C]', title: 'text-ink' },
};

const getSubjectTheme = (code = '') => {
  const key = code.trim().toUpperCase();
  return (
    SUBJECT_THEMES[key] || {
      bg: 'bg-surface-muted',
      border: 'border-line',
      code: 'text-brand',
      title: 'text-ink',
    }
  );
};

export default function TimetableGrid({
  entries = [],
  showSectionBadge = false,
  editable = false,
  onEditSlot,
  onDeleteSlot,
}) {
  const [mobileDay, setMobileDay] = useState('Monday');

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
      <div className="bg-white rounded-lg border border-line p-8 text-center text-sm text-ink-secondary">
        No timetable entries configured for the selected filters.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Compact Subject Legend */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white px-4 py-2.5 rounded-lg border border-line">
        <span className="text-xs font-medium text-ink-secondary mr-1.5">Subjects:</span>
        {Object.entries(SUBJECT_THEMES).map(([code, theme]) => (
          <span
            key={code}
            className={`inline-flex items-center px-2 py-0.5 rounded-sm text-xs font-medium border ${theme.bg} ${theme.border} ${theme.code}`}
          >
            {code}
          </span>
        ))}
      </div>

      {/* Desktop & Tablet Matrix */}
      <div className="hidden md:block bg-white rounded-lg border border-line overflow-x-auto">
        <table className="w-full border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-surface-muted border-b border-line">
              <th className="py-2.5 px-3.5 text-left text-xs font-semibold text-ink-secondary w-36 border-r border-line">
                Period / Time
              </th>
              {DAYS.map((day) => (
                <th
                  key={day}
                  className="py-2.5 px-3 text-left text-xs font-semibold text-ink-secondary border-r border-line last:border-r-0"
                >
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {periodRows.map((row) => {
              const isBreak = row.slot_type === 'Break' || row.slot_type === 'Lunch';
              if (isBreak) {
                return (
                  <tr key={row.key} className="bg-surface-muted">
                    <td className="py-2 px-3.5 border-r border-line">
                      <div className="text-xs font-semibold text-ink">{row.slot_type}</div>
                      <div className="text-xs text-ink-secondary tabular-nums">
                        {row.start_time} – {row.end_time}
                      </div>
                    </td>
                    <td colSpan={6} className="py-2 px-4 text-center text-xs font-medium text-ink-secondary">
                      {row.slot_type === 'Lunch' ? 'Midday Lunch Break' : 'Morning Recess'} ({row.start_time} – {row.end_time})
                    </td>
                  </tr>
                );
              }

              return (
                <tr key={row.key}>
                  <td className="py-2.5 px-3.5 border-r border-line align-top bg-surface-muted/50">
                    <div className="text-xs font-semibold text-ink">
                      {lecturePeriodLabel(row.period_number, row.slot_type)}
                    </div>
                    <div className="text-xs text-ink-secondary mt-0.5 tabular-nums">
                      {row.start_time} – {row.end_time}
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
                          className="p-2.5 border-r border-line last:border-r-0 text-center align-middle"
                        >
                          <span className="text-xs text-ink-muted">—</span>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={day}
                        className="p-2 border-r border-line last:border-r-0 align-top space-y-1.5"
                      >
                        {slots.map((slot) => {
                          const theme = getSubjectTheme(slot.subject_code);
                          return (
                            <div
                              key={slot.id}
                              className={`rounded p-2 border ${theme.bg} ${theme.border} group relative`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-0.5">
                                <span className={`text-xs font-semibold ${theme.code}`}>
                                  {slot.subject_code || 'VTU'}
                                </span>
                                <div className="flex items-center gap-1">
                                  {showSectionBadge && slot.section && slot.section !== 'All' && (
                                    <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-sm bg-white text-ink border border-line">
                                      Sec {slot.section}
                                    </span>
                                  )}
                                  {slot.slot_type === 'Lab' && (
                                    <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-sm bg-white text-status-success border border-status-success-border">
                                      Lab
                                    </span>
                                  )}
                                </div>
                              </div>

                              <p className={`text-xs font-medium leading-snug line-clamp-2 ${theme.title}`}>
                                {slot.subject_name}
                              </p>

                              {slot.lecturer_name && (
                                <p className="text-xs text-ink-secondary mt-1 truncate">
                                  {slot.lecturer_name}
                                </p>
                              )}

                              <div className="flex items-center justify-between mt-1 text-xs text-ink-secondary">
                                <span>{slot.room_number}</span>
                                {editable && (
                                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                                    <button
                                      type="button"
                                      onClick={() => onEditSlot?.(slot)}
                                      className="p-1 rounded bg-white hover:bg-surface-muted text-ink-secondary hover:text-brand border border-line"
                                      title="Edit slot"
                                      aria-label="Edit slot"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteSlot?.(slot)}
                                      className="p-1 rounded bg-white hover:bg-status-danger-bg text-ink-secondary hover:text-status-danger border border-line"
                                      title="Delete slot"
                                      aria-label="Delete slot"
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

      {/* Mobile Day-Tabs View */}
      <div className="md:hidden space-y-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {DAYS.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setMobileDay(day)}
              className={`h-8 px-3 rounded text-xs font-medium shrink-0 transition-colors duration-150 ${
                mobileDay === day
                  ? 'bg-brand text-white'
                  : 'bg-white text-ink-secondary border border-line'
              }`}
            >
              {day.slice(0, 3)}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {periodRows.map((row) => {
            if (row.slot_type === 'Break' || row.slot_type === 'Lunch') {
              return (
                <div
                  key={row.key}
                  className="px-3.5 py-2 rounded bg-surface-muted border border-line flex items-center justify-between text-xs font-medium text-ink-secondary"
                >
                  <span>{row.slot_type}</span>
                  <span className="tabular-nums">
                    {row.start_time} – {row.end_time}
                  </span>
                </div>
              );
            }
            const slots = lookup[mobileDay]?.[row.period_number] || [];
            if (!slots.length) return null;
            return slots.map((slot) => {
              const theme = getSubjectTheme(slot.subject_code);
              return (
                <div key={slot.id} className={`p-3.5 rounded-lg border ${theme.bg} ${theme.border}`}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`text-xs font-semibold ${theme.code}`}>
                      {slot.subject_code || 'VTU'}
                    </span>
                    <span className="text-xs text-ink-secondary tabular-nums">
                      {slot.start_time} – {slot.end_time}
                    </span>
                  </div>
                  <h4 className={`text-sm font-semibold ${theme.title}`}>{slot.subject_name}</h4>
                  <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-ink-secondary">
                    <span>{slot.lecturer_name || 'Faculty'}</span>
                    <span>{slot.room_number}</span>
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
