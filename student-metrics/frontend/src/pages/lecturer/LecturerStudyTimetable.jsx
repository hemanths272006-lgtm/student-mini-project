import React, { useState, useEffect, useMemo } from 'react';
import { LecturerService, ResourceService } from '../../services/api';
import {
  CalendarClock, Plus, Pencil, Trash2, BookOpen, Clock, Layers, X, CheckCircle2, AlertCircle, Link2
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';

const CATEGORY_OPTIONS = [
  { value: 'Slow Learner', label: 'Slow Learner (< 50%)', badge: 'Remedial' },
  { value: 'Average Learner', label: 'Average Learner (50% - 74.9%)', badge: 'Core' },
  { value: 'Fast Learner', label: 'Fast Learner (>= 75%)', badge: 'Advanced' },
];

const DAY_OPTIONS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
].map((d) => ({ value: d, label: d }));

const CATEGORY_BADGE = {
  'Fast Learner': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Average Learner': 'bg-amber-50 text-amber-700 border-amber-200',
  'Slow Learner': 'bg-rose-50 text-rose-700 border-rose-200',
};

const EMPTY_SLOT = (cat = 'Slow Learner') => ({
  day_of_week: cat === 'Slow Learner' ? 'Monday' : cat === 'Average Learner' ? 'Wednesday' : 'Friday',
  time_slot: cat === 'Slow Learner' ? '06:00 PM - 07:00 PM' : cat === 'Average Learner' ? '06:30 PM - 07:30 PM' : '07:00 PM - 08:00 PM',
  topic: '',
  activity: '',
  material_id: '',
  material_url: '',
});

export const LecturerStudyTimetable = () => {
  const [entries, setEntries] = useState([]);
  const [assignedClasses, setAssignedClasses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [filterClassKey, setFilterClassKey] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [message, setMessage] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [modalClassKey, setModalClassKey] = useState('');
  const [activeModalCategory, setActiveModalCategory] = useState('Slow Learner');
  const [slotsByCategory, setSlotsByCategory] = useState({
    'Slow Learner': EMPTY_SLOT('Slow Learner'),
    'Average Learner': EMPTY_SLOT('Average Learner'),
    'Fast Learner': EMPTY_SLOT('Fast Learner'),
  });
  const [formData, setFormData] = useState({
    classKey: '',
    learner_category: 'Slow Learner',
    day_of_week: 'Monday',
    time_slot: '06:00 PM - 07:00 PM',
    topic: '',
    activity: '',
    material_id: '',
    material_url: '',
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadEntries();
  }, [filterClassKey, filterCategory]);

  const loadInitialData = async () => {
    try {
      const [classesRes, matRes] = await Promise.all([
        LecturerService.getAssignedClasses(),
        ResourceService.list().catch(() => ({ resources: [] })),
      ]);
      const clsList = Array.isArray(classesRes) ? classesRes : [];
      setAssignedClasses(clsList);
      setMaterials(matRes?.resources || []);
      if (clsList.length > 0) {
        const firstKey = `${clsList[0].subject_id}:${clsList[0].section}`;
        setModalClassKey(firstKey);
        setFormData((prev) => ({
          ...prev,
          classKey: firstKey,
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadEntries = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterClassKey) {
        const [subId, sec] = filterClassKey.split(':');
        params.subject_id = Number(subId);
        params.section = sec;
      }
      if (filterCategory !== 'All') {
        params.learner_category = filterCategory;
      }
      const res = await LecturerService.getStudyTimetables(params);
      setEntries(res?.entries || []);
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to load study timetables.' });
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    const defaultKey =
      filterClassKey ||
      (assignedClasses[0] ? `${assignedClasses[0].subject_id}:${assignedClasses[0].section}` : '');
    setEditingEntry(null);
    setModalClassKey(defaultKey);
    setActiveModalCategory(filterCategory !== 'All' ? filterCategory : 'Slow Learner');
    setSlotsByCategory({
      'Slow Learner': EMPTY_SLOT('Slow Learner'),
      'Average Learner': EMPTY_SLOT('Average Learner'),
      'Fast Learner': EMPTY_SLOT('Fast Learner'),
    });
    setShowModal(true);
  };

  const handleLoadSampleSlots = () => {
    const clsObj = assignedClasses.find((c) => `${c.subject_id}:${c.section}` === modalClassKey);
    const subCode = clsObj?.subject_code || 'Subject';
    const subMats = materials.filter((m) => !clsObj || m.subject_id === clsObj.subject_id);
    setSlotsByCategory({
      'Slow Learner': {
        day_of_week: 'Monday',
        time_slot: '06:00 PM - 07:00 PM',
        topic: `${subCode} Module 1 Foundations & Key Definitions`,
        activity: 'Review core diagrams, rewrite step-by-step solved examples, and solve 5 basic check questions.',
        material_id: subMats[0] ? String(subMats[0].id) : '',
        material_url: '',
      },
      'Average Learner': {
        day_of_week: 'Wednesday',
        time_slot: '06:30 PM - 07:30 PM',
        topic: `${subCode} Applied Concepts & Problem Solving`,
        activity: 'Solve mid-level VTU numerical/modeling questions and complete a 20-minute topic quiz.',
        material_id: subMats[1] ? String(subMats[1].id) : subMats[0] ? String(subMats[0].id) : '',
        material_url: '',
      },
      'Fast Learner': {
        day_of_week: 'Friday',
        time_slot: '07:00 PM - 08:00 PM',
        topic: `${subCode} Advanced Architecture & Past Paper Challenges`,
        activity: 'Tackle 10-mark analytical VTU case studies, compare tradeoffs, and peer-review solutions.',
        material_id: subMats[2] ? String(subMats[2].id) : subMats[0] ? String(subMats[0].id) : '',
        material_url: '',
      },
    });
  };

  const updateActiveSlot = (field, value) => {
    setSlotsByCategory((prev) => ({
      ...prev,
      [activeModalCategory]: {
        ...prev[activeModalCategory],
        [field]: value,
      },
    }));
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setFormData({
      classKey: `${entry.subject_id}:${entry.section}`,
      learner_category: entry.learner_category,
      day_of_week: entry.day_of_week,
      time_slot: entry.time_slot,
      topic: entry.topic,
      activity: entry.activity,
      material_id: entry.material_id ? String(entry.material_id) : '',
      material_url: entry.material_url || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editingEntry) {
      if (!formData.classKey) {
        setMessage({ type: 'error', text: 'Please select an assigned subject & section.' });
        return;
      }
      const [subIdStr, sec] = formData.classKey.split(':');
      const payload = {
        subject_id: Number(subIdStr),
        section: sec,
        learner_category: formData.learner_category,
        day_of_week: formData.day_of_week,
        time_slot: formData.time_slot.trim(),
        topic: formData.topic.trim(),
        activity: formData.activity.trim(),
        material_id: formData.material_id ? Number(formData.material_id) : null,
        material_url: formData.material_url.trim() || null,
      };
      try {
        setSaving(true);
        await LecturerService.updateStudyTimetable(editingEntry.id, payload);
        setMessage({ type: 'success', text: 'Study timetable entry updated.' });
        setShowModal(false);
        await loadEntries();
      } catch (err) {
        setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to save study timetable.' });
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!modalClassKey) {
      setMessage({ type: 'error', text: 'Please select an assigned subject & section.' });
      return;
    }
    const [subIdStr, sec] = modalClassKey.split(':');
    const filledSlots = CATEGORY_OPTIONS.map((c) => [c.value, slotsByCategory[c.value]]).filter(
      ([, slot]) => slot && slot.topic.trim() && slot.activity.trim()
    );
    if (filledSlots.length === 0) {
      setMessage({ type: 'error', text: 'Fill Topic & Activity for at least one learner category (Slow, Average, or Fast).' });
      return;
    }
    try {
      setSaving(true);
      for (const [catName, slot] of filledSlots) {
        await LecturerService.createStudyTimetable({
          subject_id: Number(subIdStr),
          section: sec,
          learner_category: catName,
          day_of_week: slot.day_of_week,
          time_slot: slot.time_slot.trim(),
          topic: slot.topic.trim(),
          activity: slot.activity.trim(),
          material_id: slot.material_id ? Number(slot.material_id) : null,
          material_url: slot.material_url.trim() || null,
        });
      }
      setMessage({
        type: 'success',
        text: `Created ${filledSlots.length} study timetable slot${filledSlots.length > 1 ? 's' : ''} (${filledSlots.map(([c]) => c.replace(' Learner', '')).join(', ')}).`,
      });
      setShowModal(false);
      await loadEntries();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to create study timetable.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entryId) => {
    if (!window.confirm('Delete this study timetable entry?')) return;
    try {
      await LecturerService.deleteStudyTimetable(entryId);
      setMessage({ type: 'success', text: 'Study timetable entry removed.' });
      await loadEntries();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to delete entry.' });
    }
  };

  const classOptions = useMemo(
    () =>
      assignedClasses.map((c) => ({
        value: `${c.subject_id}:${c.section}`,
        label: `${c.subject_name} (Sec ${c.section})`,
        badge: c.subject_code,
      })),
    [assignedClasses]
  );

  const activeClassForMat = editingEntry ? formData.classKey : modalClassKey;
  const selectedModalSubjectId = activeClassForMat ? Number(activeClassForMat.split(':')[0]) : null;
  const materialOptions = useMemo(() => {
    const filtered = selectedModalSubjectId
      ? materials.filter((m) => m.subject_id === selectedModalSubjectId)
      : materials;
    return [
      { value: '', label: 'None (Optional)' },
      ...filtered.map((m) => ({
        value: String(m.id),
        label: m.title,
        badge: m.subject_code,
      })),
    ];
  }, [materials, selectedModalSubjectId]);

  return (
    <div className="space-y-6">
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <CalendarClock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Personalized Study Timetables</h2>
            <p className="text-sm text-slate-500">
              Create targeted self-study schedules per learner category (Slow, Average, Fast) for your assigned subjects &amp; sections
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={assignedClasses.length === 0}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md hover:opacity-95 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Add Study Slot</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="w-full md:w-80">
          <CustomSelect
            value={filterClassKey}
            onChange={setFilterClassKey}
            icon={BookOpen}
            clearable
            placeholder="All Assigned Subjects & Sections"
            options={[{ value: '', label: 'All Assigned Subjects & Sections' }, ...classOptions]}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', 'Slow Learner', 'Average Learner', 'Fast Learner'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                filterCategory === cat
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                  : 'bg-white text-slate-600 border-pink-100 hover:border-pink-300'
              }`}
            >
              {cat === 'All' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {message.text}
          </span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-pink-100">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white/95 rounded-2xl border border-pink-100 p-12 text-center text-slate-400">
          No study timetable entries found for your selected filters. Click &ldquo;Add Study Slot&rdquo; to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {entries.map((e) => (
            <div
              key={e.id}
              className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                      {e.subject_code || 'VTU'} • Sec {e.section}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${CATEGORY_BADGE[e.learner_category] || ''}`}>
                    {e.learner_category}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-rose-600">{e.subject_name}</p>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5">{e.topic}</h3>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{e.activity}</p>

                <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                  <Clock className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                  <span className="font-semibold text-slate-700">{e.day_of_week}</span>
                  <span>•</span>
                  <span className="font-mono">{e.time_slot}</span>
                </div>

                {(e.material_title || e.material_url) && (
                  <div className="px-3 py-2 rounded-xl bg-pink-50/70 border border-pink-100 text-[11px] text-rose-700 font-medium flex items-center gap-1.5 truncate">
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{e.material_title || e.material_url}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-pink-50 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(e)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(e.id)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Study Timetable Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingEntry ? 'Edit Study Timetable Slot' : 'Create Study Timetable (Slow / Average / Fast)'}
                </h3>
                {!editingEntry && (
                  <p className="text-xs text-slate-500">
                    Switch category tabs to create plans for one or all three learner categories together
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editingEntry ? (
              <form onSubmit={handleSave} className="space-y-3.5">
                <CustomSelect
                  label="Assigned Subject & Section"
                  value={formData.classKey}
                  onChange={(val) => setFormData({ ...formData, classKey: val, material_id: '' })}
                  icon={BookOpen}
                  options={classOptions}
                />

                <CustomSelect
                  label="Target Learner Category"
                  value={formData.learner_category}
                  onChange={(val) => setFormData({ ...formData, learner_category: val })}
                  icon={Layers}
                  options={CATEGORY_OPTIONS}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <CustomSelect
                    label="Day of Week"
                    value={formData.day_of_week}
                    onChange={(val) => setFormData({ ...formData, day_of_week: val })}
                    options={DAY_OPTIONS}
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Time Slot</label>
                    <input
                      type="text"
                      required
                      value={formData.time_slot}
                      onChange={(e) => setFormData({ ...formData, time_slot: e.target.value })}
                      placeholder="e.g. 06:00 PM - 07:00 PM"
                      className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Topic</label>
                  <input
                    type="text"
                    required
                    value={formData.topic}
                    onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                    placeholder="e.g. Module 2: Agile Sprint Planning & SRS"
                    className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Recommended Activity</label>
                  <textarea
                    rows={2}
                    required
                    value={formData.activity}
                    onChange={(e) => setFormData({ ...formData, activity: e.target.value })}
                    placeholder="e.g. Solve 5 worked examples, revise lecture slides, and practice quiz..."
                    className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>

                <CustomSelect
                  label="Linked Study Material (Optional)"
                  value={formData.material_id}
                  onChange={(val) => setFormData({ ...formData, material_id: val })}
                  clearable
                  searchable
                  placeholder="Select uploaded PDF resource"
                  options={materialOptions}
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    External Reference URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={formData.material_url}
                    onChange={(e) => setFormData({ ...formData, material_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSave} className="space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div className="flex-1">
                    <CustomSelect
                      label="Assigned Subject & Section"
                      value={modalClassKey}
                      onChange={(val) => setModalClassKey(val)}
                      icon={BookOpen}
                      options={classOptions}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadSampleSlots}
                    className="px-3.5 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold whitespace-nowrap"
                  >
                    Fill Sample (All 3 Categories)
                  </button>
                </div>

                {/* Category Tabs for Slow / Average / Fast */}
                <div className="p-3 rounded-2xl bg-pink-50/60 border border-pink-100 space-y-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-rose-600" />
                    Select Category Tab to Configure
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {CATEGORY_OPTIONS.map((cat) => {
                      const slot = slotsByCategory[cat.value];
                      const ready = Boolean(slot?.topic?.trim() && slot?.activity?.trim());
                      const active = activeModalCategory === cat.value;
                      return (
                        <button
                          key={cat.value}
                          type="button"
                          onClick={() => setActiveModalCategory(cat.value)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                            active
                              ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                              : 'bg-white text-slate-700 border-pink-200 hover:border-pink-400'
                          }`}
                        >
                          <span>{cat.value.replace(' Learner', '')}</span>
                          {ready && (
                            <span
                              className={`w-2 h-2 rounded-full ${active ? 'bg-white' : 'bg-emerald-500'}`}
                              title="Configured"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(() => {
                  const activeSlot = slotsByCategory[activeModalCategory] || EMPTY_SLOT(activeModalCategory);
                  return (
                    <div className="space-y-3 p-4 rounded-2xl bg-pink-50/30 border border-pink-100">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <CustomSelect
                          label="Day of Week"
                          value={activeSlot.day_of_week}
                          onChange={(val) => updateActiveSlot('day_of_week', val)}
                          options={DAY_OPTIONS}
                        />
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Time Slot</label>
                          <input
                            type="text"
                            value={activeSlot.time_slot}
                            onChange={(e) => updateActiveSlot('time_slot', e.target.value)}
                            placeholder="e.g. 06:00 PM - 07:00 PM"
                            className="w-full px-3.5 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          {activeModalCategory} Topic
                        </label>
                        <input
                          type="text"
                          value={activeSlot.topic}
                          onChange={(e) => updateActiveSlot('topic', e.target.value)}
                          placeholder={`Study topic for ${activeModalCategory}...`}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Recommended Activity
                        </label>
                        <textarea
                          rows={2}
                          value={activeSlot.activity}
                          onChange={(e) => updateActiveSlot('activity', e.target.value)}
                          placeholder={`Study tasks for ${activeModalCategory}...`}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                      </div>

                      <CustomSelect
                        label="Linked Study Material (Optional)"
                        value={activeSlot.material_id}
                        onChange={(val) => updateActiveSlot('material_id', val)}
                        clearable
                        searchable
                        placeholder="Select uploaded PDF resource"
                        options={materialOptions}
                      />

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          External Reference URL (Optional)
                        </label>
                        <input
                          type="url"
                          value={activeSlot.material_url}
                          onChange={(e) => updateActiveSlot('material_url', e.target.value)}
                          placeholder="https://..."
                          className="w-full px-3.5 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                      </div>
                    </div>
                  );
                })()}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Create Filled Slot(s)'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default LecturerStudyTimetable;
