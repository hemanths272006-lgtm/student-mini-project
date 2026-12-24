import React, { useState, useEffect } from 'react';
import { AdminService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import {
  GraduationCap, CheckCircle2, XCircle, Plus, Search, BookOpen, Mail, Phone,
  ShieldCheck, AlertCircle, Layers, Eye, X, Clock, CalendarDays
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';

export const AdminLecturers = () => {
  const [lecturers, setLecturers] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    employee_id: '',
    department: 'Computer Science & Engineering',
    qualification: 'M.Tech, Ph.D',
    phone: '',
    subject_name: 'Software Engineering & Project Management',
    section: 'A'
  });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadLecturers();
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res);
      })
      .catch(() => {});
  }, []);

  const loadLecturers = async () => {
    try {
      setLoading(true);
      const data = await AdminService.getLecturers();
      setLecturers(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openLecturerProfile = async (id) => {
    try {
      setProfileLoading(true);
      const detail = await AdminService.getLecturerDetail(id);
      setSelectedProfile(detail);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load lecturer profile details.' });
    } finally {
      setProfileLoading(false);
    }
  };

  const handleVerify = async (id, action) => {
    try {
      await AdminService.verifyLecturer(id, action);
      setMessage({ type: 'success', text: `Lecturer verification ${action}ed successfully.` });
      await loadLecturers();
      if (selectedProfile && selectedProfile.id === id) {
        await openLecturerProfile(id);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to update lecturer verification status.' });
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await AdminService.createLecturer({
        name: formData.name,
        email: formData.email,
        employee_id: formData.employee_id,
        department: formData.department,
        qualification: formData.qualification,
        phone: formData.phone,
        assignments: [{ subject_name: formData.subject_name, section: formData.section }]
      });
      setShowModal(false);
      setMessage({ type: 'success', text: 'Lecturer registered and assigned successfully.' });
      await loadLecturers();
      setFormData({
        name: '',
        email: '',
        employee_id: '',
        department: 'Computer Science & Engineering',
        qualification: 'M.Tech, Ph.D',
        phone: '',
        subject_name: subjects[0]?.name || 'Software Engineering & Project Management',
        section: 'A'
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to add lecturer.' });
    }
  };

  const filteredLecturers = lecturers.filter(
    (l) =>
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.employee_id.toLowerCase().includes(search.toLowerCase()) ||
      l.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Faculty Directory & Verification</h2>
            <p className="text-sm text-slate-500">
              Click any lecturer profile to inspect assigned subjects, sections, timetable & verification status
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lecturer, ID, email..."
              className="pl-9 pr-4 py-2 text-sm border border-pink-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lecturer</span>
          </button>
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLecturers.map((lec) => (
            <div
              key={lec.id}
              onClick={() => openLecturerProfile(lec.id)}
              className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md hover:border-pink-300 transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={lec.picture || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100'}
                      alt={lec.name}
                      className="w-12 h-12 rounded-full border-2 border-pink-200 object-cover"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{lec.name}</h3>
                      <p className="text-xs font-mono text-rose-600 font-bold">{lec.employee_id}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      lec.is_verified
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {lec.is_verified ? 'Verified' : 'Pending'}
                  </span>
                </div>

                <div className="text-xs text-slate-500 space-y-1">
                  <p className="flex items-center gap-1.5 truncate">
                    <Mail className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                    {lec.email}
                  </p>
                  <p>{lec.qualification} • {lec.department}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(lec.assignments || []).slice(0, 4).map((a, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-pink-50 text-rose-700 border border-pink-200 text-[10px] font-bold"
                    >
                      {a.subject_code || a.subject_name.slice(0, 12)} (Sec {a.section})
                    </span>
                  ))}
                </div>
              </div>

              <div
                className="pt-3 border-t border-pink-50 flex items-center gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => openLecturerProfile(lec.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </button>
                {lec.is_verified ? (
                  <button
                    type="button"
                    onClick={() => handleVerify(lec.id, 'reject')}
                    className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                  >
                    Revoke
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleVerify(lec.id, 'approve')}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Verify
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* One-Click Lecturer Profile & Assigned Details Drawer/Modal */}
      {(selectedProfile || profileLoading) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedProfile(null)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {profileLoading && !selectedProfile ? (
              <div className="py-16 flex justify-center">
                <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : selectedProfile && (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-pink-100 pb-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={selectedProfile.picture || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
                      alt={selectedProfile.name}
                      className="w-16 h-16 rounded-2xl border-2 border-pink-300 object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{selectedProfile.name}</h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-50 text-rose-700 border border-pink-200">
                          {selectedProfile.employee_id}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{selectedProfile.email}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {selectedProfile.qualification} • {selectedProfile.department}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedProfile(null)}
                    className="p-2 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Activity KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-2xl bg-pink-50/50 border border-pink-100 text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Assigned Students</p>
                    <p className="text-xl font-extrabold text-slate-800">{selectedProfile.stats?.assigned_students}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-pink-50/50 border border-pink-100 text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Tests Created</p>
                    <p className="text-xl font-extrabold text-rose-600">{selectedProfile.stats?.tests_created}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-pink-50/50 border border-pink-100 text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Proofs Reviewed</p>
                    <p className="text-xl font-extrabold text-emerald-600">{selectedProfile.stats?.proofs_reviewed}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-pink-50/50 border border-pink-100 text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Materials</p>
                    <p className="text-xl font-extrabold text-slate-800">{selectedProfile.stats?.materials_uploaded}</p>
                  </div>
                </div>

                {/* Assigned Subjects & Sections */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Assigned Subjects & Sections
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(selectedProfile.assignments || []).map((a, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-pink-50/40 border border-pink-100 flex items-center justify-between"
                      >
                        <div>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-pink-500 text-white">
                            {a.subject_code}
                          </span>
                          <p className="text-xs font-bold text-slate-800 mt-1">{a.subject_name}</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white border border-pink-200 text-xs font-bold text-rose-700">
                          Sec {a.section}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Assigned Timetable */}
                {selectedProfile.timetable?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Teaching Schedule
                    </h4>
                    <div className="max-h-48 overflow-y-auto space-y-1.5">
                      {selectedProfile.timetable.map((tt) => (
                        <div
                          key={tt.id}
                          className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                        >
                          <span className="font-bold text-slate-700">
                            {tt.day_of_week} • {tt.start_time}
                          </span>
                          <span className="text-rose-700 font-semibold">
                            {tt.subject_code} (Sec {tt.section})
                          </span>
                          <span className="text-slate-500">{tt.room_number}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-pink-100">
                  {selectedProfile.is_verified ? (
                    <button
                      type="button"
                      onClick={() => handleVerify(selectedProfile.id, 'reject')}
                      className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                    >
                      Revoke Verification
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleVerify(selectedProfile.id, 'approve')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Approve Lecturer Account
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Add Lecturer Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Register Faculty Lecturer</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Employee ID</label>
                  <input
                    type="text"
                    required
                    value={formData.employee_id}
                    onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                    placeholder="LEC007"
                    className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Official Email</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Primary Subject Assignment"
                  value={formData.subject_name}
                  onChange={(val) => setFormData({ ...formData, subject_name: val })}
                  icon={BookOpen}
                  options={subjects.map((s) => ({
                    value: s.name,
                    label: s.name,
                    badge: s.code,
                  }))}
                />
                <CustomSelect
                  label="Assigned Section"
                  value={formData.section}
                  onChange={(val) => setFormData({ ...formData, section: val })}
                  icon={Layers}
                  options={[
                    { value: 'A', label: 'Section A' },
                    { value: 'B', label: 'Section B' },
                    { value: 'C', label: 'Section C' },
                  ]}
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
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md"
                >
                  Register Lecturer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
