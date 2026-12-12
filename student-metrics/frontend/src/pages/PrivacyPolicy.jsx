import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Database, FileText, Lock, Mail } from 'lucide-react';

export function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-pink-50/70 to-rose-100/70 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white/95 backdrop-blur-md rounded-3xl shadow-xl border border-pink-100 p-6 sm:p-10 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-pink-100 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center shadow-md shadow-pink-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Privacy Policy</h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Student Learning Performance Analysis System (StudentMetrics)
              </p>
            </div>
          </div>
          <Link
            to="/welcome"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-pink-600 hover:text-pink-700 bg-pink-50 hover:bg-pink-100 px-3.5 py-2 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Last updated: December 2026. This Privacy Policy describes how the{' '}
          <strong className="text-slate-800">Student Learning Performance Analysis System</strong> collects, uses,
          stores, and protects academic and account information across our web and Android applications.
        </p>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-4 h-4 text-pink-500" />
            1. Information We Collect
          </h2>
          <ul className="list-disc pl-5 text-sm text-slate-600 space-y-1.5">
            <li>
              <strong>Account Details:</strong> Full name, institutional email address, role (Admin, Lecturer, or
              Student), USN / roll identifier, semester, and section.
            </li>
            <li>
              <strong>Academic Records:</strong> Subject-wise attendance logs, CIE/online assessment marks, test
              attempts, weekly timetable schedules, and learning category classifications (Fast, Average, or Slow
              Learner).
            </li>
            <li>
              <strong>Uploaded Files:</strong> Study proof submissions (PDFs, assignment scans, or study photos)
              uploaded by students and study materials uploaded by faculty/admin.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-pink-500" />
            2. How Information Is Used
          </h2>
          <ul className="list-disc pl-5 text-sm text-slate-600 space-y-1.5">
            <li>To authenticate users into their role-specific portal (Admin, Lecturer, or Student).</li>
            <li>To compute subject attendance percentages, online test scores, and academic performance insights.</li>
            <li>To serve enrolled-subject VTU study resources, question papers, and verification workflows.</li>
            <li>We do not sell, rent, or trade user data to third-party advertisers.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-pink-500" />
            3. Security & Role-Based Access Control
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Passwords are hashed using PBKDF2-HMAC-SHA256. All API requests run over HTTPS and enforce strict
            role-based access control so students only access their own records and authorized study materials, while
            lecturers only access their assigned subjects and sections.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-4 h-4 text-pink-500" />
            4. Data Deletion & Support Contact
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Students or faculty who wish to review, update, or request deletion of their institutional account or
            uploaded study proofs can contact the system administrator at{' '}
            <a href="mailto:admin@studentmetrics.edu" className="text-pink-600 font-semibold hover:underline">
              admin@studentmetrics.edu
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
