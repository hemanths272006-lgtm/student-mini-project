import React from 'react';
import { Menu, Download } from 'lucide-react';
import { StudentService } from '../services/api';

export default function Navbar({ onMenuToggle, pageTitle = 'Dashboard' }) {
  const handleExport = () => {
    window.open(StudentService.getExportCSVUrl(), '_blank');
  };

  return (
    <header className="h-14 bg-white border-b border-line sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          className="lg:hidden p-1.5 rounded text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors duration-150"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="text-base font-semibold text-ink">{pageTitle}</h2>
      </div>

      <button
        type="button"
        onClick={handleExport}
        className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium rounded text-ink bg-white hover:bg-surface-muted border border-line-strong transition-colors duration-150"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Export CSV</span>
      </button>
    </header>
  );
}
