import React, { useEffect, useState } from 'react';
import {
  CalendarDays, Plus, Layers, BookOpen, Clock, MapPin, User, X, Save, CheckCircle2
} from 'lucide-react';
import { AdminService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import TimetableGrid from '../../components/TimetableGrid';
import CustomSelect from '../../components/CustomSelect';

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

  // Modal state for Create / Edit slot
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
        slot_type: preset.type === 'Break' || preset.type === 'Lunch' ? preset.type : prev.slot_type === 'Break' || prev.slot_type === 'Lunch' ? 'Lecture' : prev.slot_type,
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
        setBanner('Timetable slot updated immediately.');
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
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Master Timetable Management</h1>
            <p className="text-sm text-slate-500">
              Manage Monday–Saturday periods, breaks, labs, faculty & rooms across sections
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md shadow-pink-500/25 hover:opacity-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Class / Break Slot</span>
          </button>
        </div>
      </div>

      {banner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {banner}
          </span>
          <button type="button" onClick={() => setBanner('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <TimetableGrid
          entries={entries}
          editable
          onEditSlot={openEditModal}
          onDeleteSlot={handleDeleteSlot}
        />
      )}

      {/* Add / Edit Slot Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-lg p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Timetable Period' : 'Add Timetable Slot'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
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

              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Period Slot"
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
                  label="Slot Type"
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
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Start Time
                  </label>
                  <input
                    type="text"
                    required
                    value={form.start_time}
                    onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    End Time
                  </label>
                  <input
                    type="text"
                    required
                    value={form.end_time}
                    onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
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

                  <div className="grid grid-cols-2 gap-3">
                    <CustomSelect
                      label="Assigned Lecturer"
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
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Classroom / Lab
                      </label>
                      <input
                        type="text"
                        value={form.room_number}
                        onChange={(e) => setForm((f) => ({ ...f, room_number: e.target.value }))}
                        placeholder="CR-501 / Web-Lab-1"
                        className="w-full px-3.5 py-2.5 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md hover:opacity-95 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : editingId ? 'Update Slot' : 'Create Slot'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
