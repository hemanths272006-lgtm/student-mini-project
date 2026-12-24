import React, { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import { LecturerService } from '../../services/api';
import TimetableGrid from '../../components/TimetableGrid';
import CustomSelect from '../../components/CustomSelect';
import { Badge } from '../../components/ui/Badge';
import { SkeletonPage } from '../../components/ui/EmptyState';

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
    return <SkeletonPage />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Teaching timetable</h2>
          <p className="text-sub text-ink-secondary">
            {data.lecturer_name} · Monday to Saturday assigned periods
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
          <Badge tone="brand">{teachingCount} periods</Badge>
        </div>
      </div>

      {error && (
        <div className="px-4 py-2.5 rounded bg-status-danger-bg border border-status-danger-border text-status-danger text-sub">
          {error}
        </div>
      )}

      <TimetableGrid entries={filteredEntries} showSectionBadge />
    </div>
  );
};

export default LecturerTimetable;
