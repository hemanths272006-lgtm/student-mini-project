import React from 'react';
import { X, Download, ExternalLink, FileText } from 'lucide-react';
import { resolveFileUrl } from '../services/api';

/**
 * Clean inline preview modal for PDFs and images (Study Materials, Proofs, Question Papers).
 */
export default function PdfPreviewModal({ isOpen, onClose, title, subtitle, fileUrl, downloadUrl, fileType }) {
  if (!isOpen || !fileUrl) return null;

  const resolvedUrl = resolveFileUrl(fileUrl);
  const resolvedDownload = downloadUrl || resolvedUrl;
  const isImage =
    fileType === 'image' ||
    /\.(png|jpe?g|gif|webp|bmp)$/i.test(resolvedUrl.split('?')[0]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-pink-50 to-rose-50/80 border-b border-pink-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">{title || 'Document Preview'}</h3>
              {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-pink-200 text-xs font-semibold text-slate-700 hover:bg-pink-50 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-pink-500" />
              <span className="hidden sm:inline">Open Tab</span>
            </a>
            <a
              href={resolvedDownload}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-semibold hover:opacity-95 shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white border border-pink-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              aria-label="Close Preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 bg-slate-100/80 overflow-auto flex items-center justify-center p-2">
          {isImage ? (
            <img
              src={resolvedUrl}
              alt={title || 'Uploaded proof'}
              className="max-w-full max-h-full object-contain rounded-xl shadow-md bg-white"
            />
          ) : (
            <iframe
              src={resolvedUrl}
              title={title || 'Document Viewer'}
              className="w-full h-full rounded-xl bg-white border border-slate-200"
            />
          )}
        </div>
      </div>
    </div>
  );
}
