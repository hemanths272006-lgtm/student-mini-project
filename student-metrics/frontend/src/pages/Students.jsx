import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Eye, Edit2, Trash2, Download, Upload } from 'lucide-react';
import { CategoryBadge, TrendBadge } from '../components/Badge';
import StudentModal from '../components/StudentModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import CSVImportModal from '../components/CSVImportModal';
import CustomSelect from '../components/CustomSelect';
import { StudentService } from '../services/api';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td, Pagination } from '../components/ui/Table';
import { EmptyState, SkeletonTable } from '../components/ui/EmptyState';

export default function Students() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, total_pages: 1 });
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSection, setSelectedSection] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('usn');
  const [sortOrder, setSortOrder] = useState('asc');

  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchStudents = async (page = 1) => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 15,
        search: searchTerm.trim() || undefined,
        section: selectedSection !== 'All' ? selectedSection : undefined,
        category: selectedCategory !== 'All' ? selectedCategory : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      };
      const res = await StudentService.getStudents(params);
      setStudents(res.students);
      setPagination(res.pagination);
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents(1);
  }, [selectedSection, selectedCategory, sortBy, sortOrder]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchStudents(1);
  };

  const handleSaveStudent = async (studentData) => {
    if (editingStudent) {
      await StudentService.updateStudent(editingStudent.id, studentData);
      showNotification('Student records updated.');
    } else {
      await StudentService.createStudent(studentData);
      showNotification('New student added.');
    }
    fetchStudents(pagination.page);
  };

  const handleConfirmDelete = async () => {
    if (!deletingStudent) return;
    setActionLoading(true);
    try {
      await StudentService.deleteStudent(deletingStudent.id);
      showNotification(`Deleted ${deletingStudent.name}.`);
      setIsDeleteOpen(false);
      setDeletingStudent(null);
      fetchStudents(pagination.page);
    } catch (err) {
      alert(err.response?.data?.detail || 'Delete failed');
    } finally {
      setActionLoading(false);
    }
  };

  const showNotification = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const openEditModal = async (studentSummary) => {
    try {
      const fullDetail = await StudentService.getStudent(studentSummary.id);
      setEditingStudent(fullDetail);
      setIsAddEditOpen(true);
    } catch (err) {
      alert('Could not load student details for editing.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold text-ink">Students</h2>
            <Badge tone="neutral">{pagination.total} enrolled</Badge>
          </div>
          <p className="text-sub text-ink-secondary mt-0.5">
            Search, filter, update assessment marks, and inspect individual performance reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setIsImportOpen(true)}>
            <Upload className="w-4 h-4" />
            <span>Import CSV</span>
          </Button>
          <Button variant="secondary" onClick={() => window.open(StudentService.getExportCSVUrl(), '_blank')}>
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </Button>
          <Button
            onClick={() => {
              setEditingStudent(null);
              setIsAddEditOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            <span>Add student</span>
          </Button>
        </div>
      </div>

      {successMsg && (
        <div className="px-4 py-2.5 bg-status-success-bg border border-status-success-border text-status-success text-sub rounded flex items-center justify-between">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-lg border border-line p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3">
        <form onSubmit={handleSearchSubmit} className="md:col-span-5 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by student name or USN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-8 pr-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="md:col-span-2">
          <CustomSelect
            value={selectedSection}
            onChange={setSelectedSection}
            options={[
              { value: 'All', label: 'All Sections' },
              { value: 'A', label: 'Section A' },
              { value: 'B', label: 'Section B' },
              { value: 'C', label: 'Section C' },
            ]}
          />
        </div>

        <div className="md:col-span-3">
          <CustomSelect
            value={selectedCategory}
            onChange={setSelectedCategory}
            options={[
              { value: 'All', label: 'All Categories' },
              { value: 'Fast Learner', label: 'Fast Learners (≥ 75%)' },
              { value: 'Average Learner', label: 'Average Learners (50–74%)' },
              { value: 'Slow Learner', label: 'Slow Learners (< 50%)' },
            ]}
          />
        </div>

        <div className="md:col-span-2">
          <CustomSelect
            value={`${sortBy}-${sortOrder}`}
            onChange={(val) => {
              const [sb, so] = val.split('-');
              setSortBy(sb);
              setSortOrder(so);
            }}
            options={[
              { value: 'usn-asc', label: 'USN (A–Z)' },
              { value: 'usn-desc', label: 'USN (Z–A)' },
              { value: 'overall_average-desc', label: 'Marks (High–Low)' },
              { value: 'overall_average-asc', label: 'Marks (Low–High)' },
              { value: 'name-asc', label: 'Name (A–Z)' },
              { value: 'attendance-desc', label: 'Attendance (High–Low)' },
            ]}
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <SkeletonTable rows={8} cols={8} />
      ) : students.length === 0 ? (
        <EmptyState
          message="No students match your current search or filters."
          actionLabel="Reset filters"
          onAction={() => {
            setSearchTerm('');
            setSelectedSection('All');
            setSelectedCategory('All');
            fetchStudents(1);
          }}
        />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>USN</Th>
                <Th>Student</Th>
                <Th>Section</Th>
                <Th align="right">Attendance</Th>
                <Th align="right">Overall avg</Th>
                <Th>Category</Th>
                <Th>Trend</Th>
                <Th>Strongest / Weakest</Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {students.map((student) => (
                <Tr key={student.id}>
                  <Td className="font-mono text-xs text-ink-secondary whitespace-nowrap">
                    <div>{student.usn}</div>
                    <span className="text-[11px] text-ink-muted">{student.student_id}</span>
                  </Td>
                  <Td>
                    <div className="font-medium text-ink">{student.name}</div>
                    <div className="text-xs text-ink-secondary">Semester {student.semester}</div>
                  </Td>
                  <Td>
                    <Badge tone="neutral">Sec {student.section}</Badge>
                  </Td>
                  <Td numeric>
                    <span className={student.attendance < 75 ? 'text-status-danger font-medium' : 'text-ink'}>
                      {student.attendance}%
                    </span>
                  </Td>
                  <Td numeric className="font-semibold">
                    {student.overall_average}%
                  </Td>
                  <Td>
                    <CategoryBadge category={student.category} />
                  </Td>
                  <Td>
                    <TrendBadge trend={student.trend} />
                  </Td>
                  <Td>
                    <div className="text-xs leading-tight max-w-[130px] truncate">
                      <span className="text-status-success block truncate">+ {student.highest_subject}</span>
                      <span className="text-status-danger block truncate">- {student.lowest_subject}</span>
                    </div>
                  </Td>
                  <Td align="right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/reports/${student.id}`)}
                        title="View report"
                        aria-label={`View report for ${student.name}`}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(student)}
                        title="Edit student"
                        aria-label={`Edit ${student.name}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeletingStudent(student);
                          setIsDeleteOpen(true);
                        }}
                        className="hover:text-status-danger hover:bg-status-danger-bg"
                        title="Delete student"
                        aria-label={`Delete ${student.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>

          <Pagination
            page={pagination.page}
            totalPages={pagination.total_pages}
            totalItems={pagination.total}
            pageSize={pagination.limit}
            onPageChange={(p) => fetchStudents(p)}
          />
        </TableContainer>
      )}

      <StudentModal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        onSave={handleSaveStudent}
        student={editingStudent}
      />

      <DeleteConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        student={deletingStudent}
        loading={actionLoading}
      />

      <CSVImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportSuccess={() => {
          showNotification('CSV imported successfully.');
          fetchStudents(1);
        }}
      />
    </div>
  );
}
