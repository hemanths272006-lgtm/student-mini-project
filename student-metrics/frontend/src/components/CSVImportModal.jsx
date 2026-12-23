import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, Download, X, AlertTriangle } from 'lucide-react';
import { StudentService } from '../services/api';

export default function CSVImportModal({ isOpen, onClose, onImportSuccess }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      if (!selected.name.endsWith('.csv')) {
        setError('Only .csv files are supported.');
        setFile(null);
      } else {
        setFile(selected);
        setError('');
        setResult(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a valid CSV file.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await StudentService.importCSV(file);
      setResult(res);
      if (res.imported_count > 0 || res.updated_count > 0) {
        onImportSuccess?.();
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'CSV upload failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSample = () => {
    window.open(StudentService.getSampleCSVUrl(), '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="bg-white rounded-lg shadow-popover border border-line w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="h-14 px-5 border-b border-line flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-ink">Import student marks (CSV)</h3>
            <p className="text-xs text-ink-secondary">Bulk upload student records and assessment scores</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div className="p-3 bg-brand-tint border border-brand-border rounded flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-brand font-medium">
              <FileText className="w-4 h-4 shrink-0" />
              <span>Download the required CSV template before uploading.</span>
            </div>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="h-8 inline-flex items-center gap-1.5 px-2.5 bg-white hover:bg-surface-muted text-ink font-medium rounded border border-line-strong transition-colors duration-150 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sample CSV</span>
            </button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border border-dashed border-line-strong hover:border-brand bg-surface-muted hover:bg-brand-tint/40 rounded-lg p-6 text-center cursor-pointer transition-colors duration-150"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".csv"
              className="hidden"
            />
            <Upload className="w-5 h-5 text-brand mx-auto mb-2" />
            <p className="text-sm font-medium text-ink">
              {file ? file.name : 'Select a CSV file from your computer'}
            </p>
            <p className="text-xs text-ink-secondary mt-1">
              Columns: usn, name, section, semester, attendance, subject, test, score
            </p>
          </div>

          {error && (
            <div className="p-3 bg-status-danger-bg border border-status-danger-border text-status-danger text-xs rounded flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="bg-surface-muted border border-line rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CheckCircle2 className="w-4 h-4 text-status-success" />
                <span>Import summary</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-white p-2.5 rounded border border-line">
                  <span className="text-ink-secondary block">Processed</span>
                  <span className="text-base font-semibold text-ink tabular-nums">{result.total_rows}</span>
                </div>
                <div className="bg-white p-2.5 rounded border border-line">
                  <span className="text-status-success block">Imported</span>
                  <span className="text-base font-semibold text-status-success tabular-nums">{result.imported_count}</span>
                </div>
                <div className="bg-white p-2.5 rounded border border-line">
                  <span className="text-brand block">Updated</span>
                  <span className="text-base font-semibold text-brand tabular-nums">{result.updated_count}</span>
                </div>
              </div>

              {result.errors && result.errors.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-status-warning mb-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Row warnings ({result.error_count})</span>
                  </div>
                  <ul className="text-xs text-status-danger bg-status-danger-bg p-2.5 rounded border border-status-danger-border space-y-1 max-h-32 overflow-y-auto">
                    {result.errors.map((errStr, idx) => (
                      <li key={idx}>• {errStr}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-surface-muted border-t border-line flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 text-sub font-medium text-ink bg-white border border-line-strong rounded hover:bg-surface-muted transition-colors duration-150"
          >
            {result ? 'Done' : 'Cancel'}
          </button>
          {!result && (
            <button
              type="button"
              onClick={handleUpload}
              disabled={loading || !file}
              className="h-9 inline-flex items-center gap-1.5 px-4 text-sub font-medium text-white bg-brand hover:bg-brand-hover rounded transition-colors duration-150 disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              <span>{loading ? 'Uploading...' : 'Upload CSV'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
