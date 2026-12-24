import React, { useState, useEffect } from 'react';
import { StudentPortalService } from '../../services/api';
import TimetableGrid from '../../components/TimetableGrid';
import { Badge, SkeletonPage } from '../../components/ui';

export const StudentTimetable = () => {
  const [slots, setSlots] = useState([]);
  const [meta, setMeta] = useState({ section: 'A', semester: 5 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTimetable();
  }, []);

  const loadTimetable = async () => {
    try {
      setLoading(true);
      const data = await StudentPortalService.getTimetable();
      if (Array.isArray(data)) {
        setSlots(data);
      } else {
        setSlots(data.entries || data.slots || []);
        setMeta({ section: data.section || 'A', semester: data.semester || 5 });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <SkeletonPage />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Weekly class timetable</h2>
          <p className="text-sub text-ink-secondary">
            Monday to Saturday VTU schedule with assigned lecturers, classrooms, and break slots.
          </p>
        </div>

        <Badge tone="brand">
          Section {meta.section} · Semester {meta.semester}
        </Badge>
      </div>

      <TimetableGrid entries={slots} />
    </div>
  );
};
