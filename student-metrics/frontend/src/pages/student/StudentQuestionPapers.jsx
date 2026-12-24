import React, { useState, useEffect } from 'react';
import {
  StudentPortalService,
  StudentService,
  DEFAULT_VTU_SUBJECTS,
  getPaperFileUrl,
  resolveFileUrl,
} from '../../services/api';
import { BookOpen, Calendar, Download, Eye, FileArchive } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  SkeletonTable,
  Table,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '../../components/ui';

export const StudentQuestionPapers = () => {
  const [papers, setPapers] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [loading, setLoading] = useState(true);
  const [subjectId, setSubjectId] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [previewItem, setPreviewItem] = useState(null);

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadPapers();
  }, [subjectId, academicYear]);

  const loadPapers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (subjectId) params.subject_id = Number(subjectId);
      if (academicYear) params.academic_year = academicYear;
      const data = await StudentPortalService.getPreviousPapers(params);
      setPapers(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-ink">Previous year question papers</h2>
        <p className="text-sub text-ink-secondary">
          VTU Semester V model and past examination question papers indexed by subject and academic year.
        </p>
      </div>

      <Card>
        <div className="p-4 flex flex-wrap items-center gap-3">
          <div className="w-44">
            <CustomSelect
              label="Academic Year"
              value={academicYear}
              onChange={setAcademicYear}
              icon={Calendar}
              clearable
              placeholder="All Years"
              options={[
                { value: '', label: 'All Years' },
                { value: '2025', label: '2025 Papers' },
                { value: '2024', label: '2024 Papers' },
                { value: '2023', label: '2023 Papers' },
              ]}
            />
          </div>

          <div className="w-64">
            <CustomSelect
              label="Subject"
              value={subjectId}
              onChange={setSubjectId}
              icon={BookOpen}
              clearable
              placeholder="All Subjects"
              options={[
                { value: '', label: 'All Subjects' },
                ...subjects.map((sub) => ({
                  value: String(sub.id),
                  label: sub.name,
                  badge: sub.code,
                })),
              ]}
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <SkeletonTable rows={5} cols={5} />
      ) : papers.length === 0 ? (
        <EmptyState icon={FileArchive} message="No previous year question papers matched your filters." />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>Title</Th>
                <Th>Subject</Th>
                <Th>Year</Th>
                <Th>Semester</Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {papers.map((p) => {
                const isInternal = p.file_url && p.file_url.startsWith('/uploads/');
                const viewHref = isInternal ? getPaperFileUrl(p.id, false) : resolveFileUrl(p.file_url);
                const downloadHref = isInternal ? getPaperFileUrl(p.id, true) : resolveFileUrl(p.file_url);

                return (
                  <Tr key={p.id}>
                    <Td className="font-medium text-ink">{p.title}</Td>
                    <Td>
                      <Badge tone="brand">{p.subject_name}</Badge>
                    </Td>
                    <Td className="font-mono text-xs text-ink-secondary">{p.academic_year}</Td>
                    <Td className="text-xs text-ink-secondary">Sem {p.semester}</Td>
                    <Td align="right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setPreviewItem({
                              title: p.title,
                              subtitle: `${p.subject_name} (${p.academic_year})`,
                              fileUrl: viewHref,
                              downloadUrl: downloadHref,
                              fileType: 'pdf',
                            })
                          }
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview
                        </Button>
                        <a href={downloadHref} download target="_blank" rel="noopener noreferrer">
                          <Button variant="primary" size="sm">
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </Button>
                        </a>
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </TableContainer>
      )}

      <PdfPreviewModal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title}
        subtitle={previewItem?.subtitle}
        fileUrl={previewItem?.fileUrl}
        downloadUrl={previewItem?.downloadUrl}
        fileType={previewItem?.fileType}
      />
    </div>
  );
};
