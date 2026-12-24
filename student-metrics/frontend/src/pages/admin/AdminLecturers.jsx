import React, { useState, useEffect, useMemo } from 'react';
import { AdminService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import { Plus, Search, BookOpen, Layers } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { StatRow, StatBlock } from '../../components/ui/StatBlock';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/Table';
import { EmptyState, SkeletonTable } from '../../components/ui/EmptyState';

export const AdminLecturers = () => {
  const [lecturers, setLecturers] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('employee_id');
  const [sortDir, setSortDir] = useState('asc');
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
    section: 'A',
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
        assignments: [{ subject_name: formData.subject_name, section: formData.section }],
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
        section: 'A',
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to add lecturer.' });
    }
  };

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const filteredLecturers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = lecturers.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.employee_id.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      const av = String(a[sortBy] || '').toLowerCase();
      const bv = String(b[sortBy] || '').toLowerCase();
      return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [lecturers, search, sortBy, sortDir]);

  return (
    <div className="space-y-5">
      {/* Header & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Lecturers</h2>
          <p className="text-sub text-ink-secondary">
            Manage faculty accounts, subject allocations, and account verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, email..."
              className="w-full h-9 pl-8 pr-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
            />
          </div>
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4" />
            <span>Add lecturer</span>
          </Button>
        </div>
      </div>

      {message && (
        <div
          className={`px-4 py-2.5 rounded border text-sub flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-status-success-bg border-status-success-border text-status-success'
              : 'bg-status-danger-bg border-status-danger-border text-status-danger'
          }`}
        >
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={6} cols={6} />
      ) : filteredLecturers.length === 0 ? (
        <EmptyState
          message="No lecturers match your current search."
          actionLabel={search ? 'Clear search' : 'Add lecturer'}
          onAction={search ? () => setSearch('') : () => setShowModal(true)}
        />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th sortable sorted={sortBy === 'employee_id' ? sortDir : null} onSort={() => toggleSort('employee_id')}>
                  Emp ID
                </Th>
                <Th sortable sorted={sortBy === 'name' ? sortDir : null} onSort={() => toggleSort('name')}>
                  Faculty member
                </Th>
                <Th>Department</Th>
                <Th>Assigned subjects</Th>
                <Th sortable sorted={sortBy === 'is_verified' ? sortDir : null} onSort={() => toggleSort('is_verified')}>
                  Status
                </Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {filteredLecturers.map((lec) => (
                <Tr key={lec.id} onClick={() => openLecturerProfile(lec.id)}>
                  <Td className="font-mono text-xs text-ink-secondary">{lec.employee_id}</Td>
                  <Td>
                    <div className="font-medium text-ink">{lec.name}</div>
                    <div className="text-xs text-ink-secondary">{lec.email}</div>
                  </Td>
                  <Td>
                    <div className="text-sub text-ink">{lec.department}</div>
                    <div className="text-xs text-ink-secondary">{lec.qualification}</div>
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {(lec.assignments || []).slice(0, 3).map((a, idx) => (
                        <Badge key={idx} tone="neutral">
                          {a.subject_code || a.subject_name.slice(0, 12)} · Sec {a.section}
                        </Badge>
                      ))}
                      {(lec.assignments || []).length > 3 && (
                        <Badge tone="neutral">+{lec.assignments.length - 3}</Badge>
                      )}
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={lec.is_verified ? 'success' : 'warning'}>
                      {lec.is_verified ? 'Verified' : 'Pending'}
                    </Badge>
                  </Td>
                  <Td align="right">
                    <div
                      className="inline-flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button variant="secondary" size="sm" onClick={() => openLecturerProfile(lec.id)}>
                        Details
                      </Button>
                      {lec.is_verified ? (
                        <Button variant="ghost" size="sm" onClick={() => handleVerify(lec.id, 'reject')}>
                          Revoke
                        </Button>
                      ) : (
                        <Button variant="primary" size="sm" onClick={() => handleVerify(lec.id, 'approve')}>
                          Verify
                        </Button>
                      )}
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      )}

      {/* Lecturer Profile Modal */}
      <Modal
        isOpen={Boolean(selectedProfile || profileLoading)}
        onClose={() => setSelectedProfile(null)}
        title={selectedProfile?.name || 'Lecturer profile'}
        subtitle={selectedProfile ? `${selectedProfile.employee_id} · ${selectedProfile.email}` : undefined}
        maxWidth="max-w-2xl"
        footer={
          selectedProfile && (
            <>
              <Button variant="secondary" onClick={() => setSelectedProfile(null)}>
                Close
              </Button>
              {selectedProfile.is_verified ? (
                <Button variant="danger" onClick={() => handleVerify(selectedProfile.id, 'reject')}>
                  Revoke verification
                </Button>
              ) : (
                <Button variant="primary" onClick={() => handleVerify(selectedProfile.id, 'approve')}>
                  Approve account
                </Button>
              )}
            </>
          )
        }
      >
        {profileLoading && !selectedProfile ? (
          <div className="py-10 text-center text-sm text-ink-secondary">Loading lecturer details...</div>
        ) : (
          selectedProfile && (
            <div className="space-y-5">
              <div className="text-xs text-ink-secondary">
                {selectedProfile.qualification} · {selectedProfile.department}
              </div>

              <StatRow className="lg:grid-cols-4">
                <StatBlock label="Students" value={selectedProfile.stats?.assigned_students ?? 0} />
                <StatBlock label="Tests created" value={selectedProfile.stats?.tests_created ?? 0} />
                <StatBlock label="Proofs reviewed" value={selectedProfile.stats?.proofs_reviewed ?? 0} />
                <StatBlock label="Materials" value={selectedProfile.stats?.materials_uploaded ?? 0} />
              </StatRow>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-2">
                  Assigned subjects and sections
                </h4>
                <div className="border border-line rounded-lg divide-y divide-line">
                  {(selectedProfile.assignments || []).map((a, idx) => (
                    <div key={idx} className="px-3.5 py-2.5 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-mono text-xs font-semibold text-brand mr-2">{a.subject_code}</span>
                        <span className="font-medium text-ink">{a.subject_name}</span>
                      </div>
                      <Badge tone="neutral">Section {a.section}</Badge>
                    </div>
                  ))}
                </div>
              </div>

              {selectedProfile.timetable?.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-2">
                    Teaching schedule
                  </h4>
                  <div className="border border-line rounded-lg divide-y divide-line max-h-48 overflow-y-auto">
                    {selectedProfile.timetable.map((tt) => (
                      <div key={tt.id} className="px-3.5 py-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-ink">
                          {tt.day_of_week} · {tt.start_time}
                        </span>
                        <span className="text-brand font-medium">
                          {tt.subject_code} (Sec {tt.section})
                        </span>
                        <span className="text-ink-secondary">{tt.room_number}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </Modal>

      {/* Add Lecturer Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Register lecturer"
        subtitle="Create an individual faculty login and initial subject allocation"
        maxWidth="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-lecturer-form">
              Register lecturer
            </Button>
          </>
        }
      >
        <form id="create-lecturer-form" onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Full name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Employee ID *</label>
              <input
                type="text"
                required
                value={formData.employee_id}
                onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                placeholder="LEC007"
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Official email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              label="Primary subject"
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
              label="Assigned section"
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
        </form>
      </Modal>
    </div>
  );
};

export default AdminLecturers;
