import React from 'react';
import { Trash2, X } from 'lucide-react';

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, student, loading }) {
  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="bg-white rounded-lg shadow-popover border border-line w-full max-w-md overflow-hidden">
        <div className="h-14 px-5 border-b border-line flex items-center justify-between">
          <h3 className="text-base font-semibold text-ink">Delete student record</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm text-ink-secondary leading-relaxed">
            Delete <span className="font-semibold text-ink">{student.name}</span> (USN:{' '}
            <span className="font-mono text-ink font-medium">{student.usn}</span>)? All assessment marks
            and performance history for this student will be permanently removed.
          </p>
        </div>

        <div className="px-5 py-3 bg-surface-muted border-t border-line flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="h-9 px-3.5 text-sub font-medium text-ink bg-white border border-line-strong rounded hover:bg-surface-muted transition-colors duration-150"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 text-sub font-medium text-white bg-status-danger hover:bg-[#991B1B] rounded transition-colors duration-150 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>{loading ? 'Deleting...' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
