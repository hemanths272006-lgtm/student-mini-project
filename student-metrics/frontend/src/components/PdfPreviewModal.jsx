import React, { useEffect, useRef, useState } from 'react';
import { X, Download, ExternalLink, FileText, Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { resolveFileUrl } from '../services/api';

export default function PdfPreviewModal({
  isOpen,
  onClose,
  title,
  subtitle,
  fileUrl,
  downloadUrl,
  onDownload,
  downloading = false,
  fileType,
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const modalRef = useRef(null);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    if (isOpen) setZoom(100);
  }, [isOpen, fileUrl]);

  if (!isOpen || !fileUrl) return null;

  const resolvedUrl = resolveFileUrl(fileUrl);
  const resolvedDownload = downloadUrl || resolvedUrl;
  const isImage =
    fileType === 'image' ||
    (!resolvedUrl.startsWith('blob:') && /\.(png|jpe?g|gif|webp|bmp)$/i.test(resolvedUrl.split('?')[0]));

  const toggleFullscreen = () => {
    if (!modalRef.current) return;
    if (!document.fullscreenElement) {
      modalRef.current.requestFullscreen?.().catch(() => setIsFullscreen(true));
    } else {
      document.exitFullscreen?.().catch(() => setIsFullscreen(false));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={modalRef}
        className={`bg-white border border-line shadow-popover flex flex-col overflow-hidden ${
          isFullscreen ? 'w-screen h-screen rounded-none' : 'w-full max-w-5xl h-[88vh] rounded-lg'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar Header */}
        <div className="px-4 sm:px-5 py-3 bg-surface-muted border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded bg-brand-tint text-brand border border-brand-border flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-ink truncate">{title || 'Document preview'}</h3>
              {subtitle && <p className="text-xs text-ink-secondary truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {/* Zoom Controls */}
            <div className="inline-flex items-center bg-white border border-line-strong rounded overflow-hidden">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(50, z - 25))}
                title="Zoom out"
                aria-label="Zoom out"
                className="h-8 px-2 text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors duration-150"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-medium text-ink tabular-nums border-x border-line">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(200, z + 25))}
                title="Zoom in"
                aria-label="Zoom in"
                className="h-8 px-2 text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors duration-150"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {zoom !== 100 && (
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  title="Reset zoom"
                  aria-label="Reset zoom"
                  className="h-8 px-2 border-l border-line text-ink-secondary hover:bg-surface-muted hover:text-ink"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded bg-white border border-line-strong text-xs font-medium text-ink hover:bg-surface-muted transition-colors duration-150"
              title="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </button>

            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded bg-white border border-line-strong text-xs font-medium text-ink hover:bg-surface-muted transition-colors duration-150"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Open tab</span>
            </a>

            {onDownload ? (
              <button
                type="button"
                onClick={onDownload}
                disabled={downloading}
                className="h-8 inline-flex items-center gap-1.5 px-3 rounded bg-brand hover:bg-brand-hover text-white text-xs font-medium transition-colors duration-150 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{downloading ? 'Downloading...' : 'Download'}</span>
              </button>
            ) : (
              <a
                href={resolvedDownload}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 inline-flex items-center gap-1.5 px-3 rounded bg-brand hover:bg-brand-hover text-white text-xs font-medium transition-colors duration-150"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 inline-flex items-center justify-center rounded bg-white border border-line-strong text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors duration-150"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 bg-app overflow-auto flex items-center justify-center p-3">
          {isImage ? (
            <img
              src={resolvedUrl}
              alt={title || 'Document'}
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center center' }}
              className="max-w-full max-h-full object-contain rounded border border-line bg-white transition-transform duration-150"
            />
          ) : (
            <div
              style={{ width: `${zoom}%`, height: `${zoom}%`, minWidth: '100%', minHeight: '100%' }}
              className="flex-1"
            >
              <iframe
                src={resolvedUrl}
                title={title || 'Document viewer'}
                className="w-full h-full rounded border border-line bg-white"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
