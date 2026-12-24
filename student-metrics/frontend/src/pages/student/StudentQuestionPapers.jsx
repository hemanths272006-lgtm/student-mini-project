import React, { useState, useEffect } from 'react';
import {
  StudentPortalService, StudentService, DEFAULT_VTU_SUBJECTS,
  getPaperFileUrl, resolveFileUrl
} from '../../services/api';
import { FileArchive, Download, Calendar, BookOpen, Eye } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';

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
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <FileArchive className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Previous Year Question Papers</h2>
            <p className="text-sm text-slate-500">
              Access VTU Semester V model & previous examination PDFs by subject and year
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-40">
            <CustomSelect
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
      </div>

      {loading ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-pink-100">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : papers.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-pink-100 text-slate-400">
          No previous year papers found matching your criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {papers.map((p) => {
            const isInternal = p.file_url && p.file_url.startsWith('/uploads/');
            const viewHref = isInternal ? getPaperFileUrl(p.id, false) : resolveFileUrl(p.file_url);
            const downloadHref = isInternal ? getPaperFileUrl(p.id, true) : resolveFileUrl(p.file_url);

            return (
              <div
                key={p.id}
                className="bg-white p-5 rounded-2xl border border-pink-100 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-gradient-to-r from-pink-500 to-rose-500 text-white">
                      {p.subject_name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-pink-50 text-rose-700 border border-pink-200 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {p.academic_year}
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-900 text-sm leading-snug">{p.title}</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Semester {p.semester} &bull; VTU Question Paper
                  </p>
                </div>

                <div className="pt-3 border-t border-pink-50 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewItem({
                        title: p.title,
                        subtitle: `${p.subject_name} (${p.academic_year})`,
                        fileUrl: viewHref,
                        downloadUrl: downloadHref,
                        fileType: 'pdf',
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <a
                    href={downloadHref}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold hover:opacity-95"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </a>
                </div>
              </div>
            );
          })}
        </div>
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
