import React, { useEffect, useState } from 'react';
import { Layers, BookOpen, Calendar, AlertTriangle } from 'lucide-react';
import { AdminService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import CustomSelect from '../../components/CustomSelect';
import { Badge } from '../../components/ui/Badge';
import { StatBlock } from '../../components/ui/StatBlock';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/Table';
import { EmptyState, SkeletonTable } from '../../components/ui/EmptyState';

export const AdminAttendance = () => {
  const [section, setSection] = useState('All');
  const [subjectId, setSubjectId] = useState('');
  const [view, setView] = useState('monthly');
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => Array.isArray(res) && res.length && setSubjects(res))
      .catch(() => {});
  }, []);

  const loadAttendance = async () => {
    setLoading(true);
    try {
      const params = { view };
      if (section !== 'All') params.section = section;
      if (subjectId) params.subject_id = Number(subjectId);
      const res = await AdminService.getAttendance(params);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [section, subjectId, view]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Attendance analytics</h2>
          <p className="text-sub text-ink-secondary">
            Daily, weekly, and monthly subject-wise attendance across Sections A, B, and C.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-40">
            <CustomSelect
              value={section}
              onChange={setSection}
              icon={Layers}
              options={[
                { value: 'All', label: 'All Sections' },
                { value: 'A', label: 'Section A' },
                { value: 'B', label: 'Section B' },
                { value: 'C', label: 'Section C' },
              ]}
            />
          </div>
          <div className="w-56">
            <CustomSelect
              value={subjectId}
              onChange={setSubjectId}
              icon={BookOpen}
              placeholder="All Subjects"
              clearable
              options={[
                { value: '', label: 'All Subjects' },
                ...subjects.map((s) => ({ value: String(s.id), label: s.name, badge: s.code })),
              ]}
            />
          </div>
          <div className="w-40">
            <CustomSelect
              value={view}
              onChange={setView}
              icon={Calendar}
              options={[
                { value: 'daily', label: 'Daily View' },
                { value: 'weekly', label: 'Weekly View' },
                { value: 'monthly', label: 'Monthly View' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Section Summary Bar */}
      {(data?.section_summary || []).length > 0 && (
        <div className="bg-white border border-line rounded-lg grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-line">
          {data.section_summary.map((sec) => (
            <StatBlock
              key={sec.section}
              label={`Section ${sec.section}`}
              value={`${sec.percentage}%`}
              delta={`${sec.attended}/${sec.conducted} present · ${sec.absent} absent`}
              deltaTone={sec.percentage < 75 ? 'danger' : 'success'}
            />
          ))}
        </div>
      )}

      {data?.low_attendance_count > 0 && (
        <div className="px-4 py-2.5 rounded bg-status-danger-bg border border-status-danger-border flex items-center gap-2 text-sub font-medium text-status-danger">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{data.low_attendance_count} students are below 75% attendance under the current filter.</span>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={8} cols={7} />
      ) : !(data?.student_summary || []).length ? (
        <EmptyState message="No attendance records found for the selected filter." />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>USN</Th>
                <Th>Student name</Th>
                <Th>Section</Th>
                <Th align="right">Conducted</Th>
                <Th align="right">Attended</Th>
                <Th align="right">Missed</Th>
                <Th align="right">Attendance %</Th>
              </tr>
            </Thead>
            <Tbody>
              {(data?.student_summary || []).slice(0, 100).map((st) => (
                <Tr key={st.student_id}>
                  <Td className="font-mono text-xs text-ink-secondary">{st.usn}</Td>
                  <Td className="font-medium text-ink">{st.name}</Td>
                  <Td>
                    <Badge tone="neutral">Sec {st.section}</Badge>
                  </Td>
                  <Td numeric>{st.conducted}</Td>
                  <Td numeric className="text-status-success font-medium">{st.attended}</Td>
                  <Td numeric className="text-status-danger font-medium">{st.missed}</Td>
                  <Td align="right">
                    <Badge tone={st.low_attendance_warning ? 'danger' : 'success'}>
                      {st.percentage}%
                    </Badge>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
};

export default AdminAttendance;
