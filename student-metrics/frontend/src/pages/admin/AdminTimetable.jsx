import React, { useEffect, useState } from 'react';
import { CalendarDays, Plus, Layers, BookOpen, Clock, User, Save } from 'lucide-react';
import { AdminService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import TimetableGrid from '../../components/TimetableGrid';
import CustomSelect from '../../components/CustomSelect';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { SkeletonPage } from '../../components/ui/EmptyState';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PERIOD_PRESETS = [
  { value: 1, label: 'Period 1 (09:00 AM - 09:55 AM)', start: '09:00 AM', end: '09:55 AM', type: 'Lecture' },
  { value: 2, label: 'Period 2 (09:55 AM - 10:50 AM)', start: '09:55 AM', end: '10:50 AM', type: 'Lecture' },
  { value: 3, label: 'Morning Break (10:50 AM - 11:10 AM)', start: '10:50 AM', end: '11:10 AM', type: 'Break' },
  { value: 4, label: 'Period 3 (11:10 AM - 12:05 PM)', start: '11:10 AM', end: '12:05 PM', type: 'Lecture' },
  { value: 5, label: 'Period 4 (12:05 PM - 01:00 PM)', start: '12:05 PM', end: '01:00 PM', type: 'Lecture' },
  { value: 6, label: 'Lunch Break (01:00 PM - 01:45 PM)', start: '01:00 PM', end: '01:45 PM', type: 'Lunch' },
  { value: 7, label: 'Period 5 (01:45 PM - 02:40 PM)', start: '01:45 PM', end: '02:40 PM', type: 'Lecture' },
  { value: 8, label: 'Period 6 (02:40 PM - 03:35 PM)', start: '02:40 PM', end: '03:35 PM', type: 'Lecture' },
];

export const AdminTimetable = () => {
  const [sectionFilter, setSectionFilter] = useState('A');
  const [entries, setEntries] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    section: 'A',
    day_of_week: 'Monday',
    period_number: 1,
    slot_type: 'Lecture',
    start_time: '09:00 AM',
    end_time: '09:55 AM',
    subject_id: '',
    lecturer_name: '',
    room_number: 'CR-501',
  });
  const [saving, setSaving] = useState(false);

  const loadData = async (sec = sectionFilter) => {
    setLoading(true);
    try {
      const [ttRes, subRes, lecRes] = await Promise.all([
        AdminService.getTimetable({ section: sec }),
        StudentService.getSubjects().catch(() => DEFAULT_VTU_SUBJECTS),
        AdminService.getLecturers().catch(() => []),
      ]);
      setEntries(ttRes.entries || []);
      if (Array.isArray(subRes) && subRes.length) setSubjects(subRes);
      if (Array.isArray(lecRes)) setLecturers(lecRes);
    } catch (err) {
      console.error(err);
      setError('Failed to load master timetable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(sectionFilter);
  }, [sectionFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    const firstSub = subjects[0];
    setForm({
      section: sectionFilter,
      day_of_week: 'Monday',
      period_number: 1,
      slot_type: 'Lecture',
      start_time: '09:00 AM',
      end_time: '09:55 AM',
      subject_id: firstSub ? firstSub.id : '',
      lecturer_name: lecturers[0]?.name || 'Dr. Vikram Hegde',
      room_number: `CR-50${sectionFilter === 'A' ? '1' : sectionFilter === 'B' ? '2' : '3'}`,
    });
    setModalOpen(true);
  };

  const openEditModal = (slot) => {
    setEditingId(slot.id);
    setForm({
      section: slot.section || sectionFilter,
      day_of_week: slot.day_of_week,
      period_number: slot.period_number || 1,
      slot_type: slot.slot_type || 'Lecture',
      start_time: slot.start_time,
      end_time: slot.end_time,
      subject_id: slot.subject_id || '',
      lecturer_name: slot.lecturer_name || '',
      room_number: slot.room_number || 'CR-501',
    });
    setModalOpen(true);
  };

  const handlePeriodPresetChange = (pNum) => {
    const preset = PERIOD_PRESETS.find((p) => Number(p.value) === Number(pNum));
    if (preset) {
      setForm((prev) => ({
        ...prev,
        period_number: Number(pNum),
        start_time: preset.start,
        end_time: preset.end,
        slot_type:
          preset.type === 'Break' || preset.type === 'Lunch'
            ? preset.type
            : prev.slot_type === 'Break' || prev.slot_type === 'Lunch'
            ? 'Lecture'
            : prev.slot_type,
      }));
    }
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        period_number: Number(form.period_number),
        subject_id:
          form.slot_type === 'Break' || form.slot_type === 'Lunch'
            ? null
            : Number(form.subject_id),
      };
      if (editingId) {
        await AdminService.updateTimetableSlot(editingId, payload);
        setBanner('Timetable slot updated.');
      } else {
        await AdminService.createTimetableSlot(payload);
        setBanner('New timetable period created.');
      }
      setModalOpen(false);
      await loadData(sectionFilter);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save timetable slot.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlot = async (slot) => {
    if (!window.confirm(`Delete ${slot.day_of_week} ${slot.start_time} (${slot.subject_name})?`)) {
      return;
    }
    try {
      await AdminService.deleteTimetableSlot(slot.id);
      setBanner('Timetable slot deleted.');
      await loadData(sectionFilter);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete slot.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Master timetable</h2>
          <p className="text-sub text-ink-secondary">
            Manage Monday–Saturday periods, breaks, labs, faculty, and classrooms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-44">
            <CustomSelect
              value={sectionFilter}
              onChange={setSectionFilter}
              icon={Layers}
              options={[
                { value: 'A', label: 'Section A', badge: 'Sem V' },
                { value: 'B', label: 'Section B', badge: 'Sem V' },
                { value: 'C', label: 'Section C', badge: 'Sem V' },
              ]}
            />
          </div>
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            <span>Add slot</span>
          </Button>
        </div>
      </div>

      {banner && (
        <div className="px-4 py-2.5 rounded bg-status-success-bg border border-status-success-border text-status-success text-sub flex items-center justify-between">
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="px-4 py-2.5 rounded bg-status-danger-bg border border-status-danger-border text-status-danger text-sub">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonPage />
      ) : (
        <TimetableGrid
          entries={entries}
          editable
          onEditSlot={openEditModal}
          onDeleteSlot={handleDeleteSlot}
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit timetable slot' : 'Add timetable slot'}
        maxWidth="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-timetable-form" disabled={saving}>
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : editingId ? 'Update slot' : 'Create slot'}</span>
            </Button>
          </>
        }
      >
        <form id="admin-timetable-form" onSubmit={handleSaveSlot} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              label="Section"
              value={form.section}
              onChange={(val) => setForm((f) => ({ ...f, section: val }))}
              icon={Layers}
              options={[
                { value: 'A', label: 'Section A' },
                { value: 'B', label: 'Section B' },
                { value: 'C', label: 'Section C' },
              ]}
            />
            <CustomSelect
              label="Weekday"
              value={form.day_of_week}
              onChange={(val) => setForm((f) => ({ ...f, day_of_week: val }))}
              icon={CalendarDays}
              options={DAYS.map((d) => ({ value: d, label: d }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              label="Period slot"
              value={form.period_number}
              onChange={handlePeriodPresetChange}
              icon={Clock}
              options={PERIOD_PRESETS.map((p) => ({
                value: p.value,
                label: p.label.split(' (')[0],
                sublabel: p.label.split('(')[1]?.replace(')', ''),
              }))}
            />
            <CustomSelect
              label="Slot type"
              value={form.slot_type}
              onChange={(val) => setForm((f) => ({ ...f, slot_type: val }))}
              options={[
                { value: 'Lecture', label: 'Theory Lecture' },
                { value: 'Lab', label: 'Practical / Lab' },
                { value: 'Break', label: 'Morning Break' },
                { value: 'Lunch', label: 'Lunch Break' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Start time</label>
              <input
                type="text"
                required
                value={form.start_time}
                onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">End time</label>
              <input
                type="text"
                required
                value={form.end_time}
                onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>
          </div>

          {form.slot_type !== 'Break' && form.slot_type !== 'Lunch' && (
            <>
              <CustomSelect
                label="Subject"
                value={form.subject_id}
                onChange={(val) => setForm((f) => ({ ...f, subject_id: val }))}
                icon={BookOpen}
                searchable
                options={subjects.map((s) => ({
                  value: s.id,
                  label: s.name,
                  badge: s.code,
                }))}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <CustomSelect
                  label="Assigned lecturer"
                  value={form.lecturer_name}
                  onChange={(val) => setForm((f) => ({ ...f, lecturer_name: val }))}
                  icon={User}
                  searchable
                  options={[
                    ...lecturers.map((l) => ({
                      value: l.name,
                      label: l.name,
                      badge: l.employee_id,
                    })),
                    { value: 'Dept. Activity Coordinator', label: 'Dept. Activity Coordinator' },
                  ]}
                />
                <div className="space-y-1">
                  <label className="block text-sub font-medium text-ink">Classroom / Lab</label>
                  <input
                    type="text"
                    value={form.room_number}
                    onChange={(e) => setForm((f) => ({ ...f, room_number: e.target.value }))}
                    placeholder="CR-501 / Web-Lab-1"
                    className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
                  />
                </div>
              </div>
            </>
          )}
        </form>
      </Modal>
    </div>
  );
};

export default AdminTimetable;
