import React from 'react';
import { Link } from 'react-router-dom';
import { LogoWordmark } from '../components/ui/LogoWordmark';

export function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-app text-ink flex flex-col">
      <header className="bg-white border-b border-line">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/welcome">
            <LogoWordmark size={24} />
          </Link>
          <Link to="/welcome" className="text-xs font-medium text-brand hover:underline">
            ← Back to home
          </Link>
        </div>
      </header>

      <main className="flex-1 py-8 px-4 sm:px-6">
        <article className="max-w-3xl mx-auto bg-white rounded-lg border border-line p-6 sm:p-8 space-y-6">
          <div className="border-b border-line pb-4">
            <h1 className="text-2xl font-semibold text-ink">Privacy Policy</h1>
            <p className="text-xs text-ink-secondary mt-1">
              Last updated: December 2026 • Maharaja Institute of Technology Thandavapura (StudentMetrics)
            </p>
          </div>

          <p className="text-sm text-ink-secondary leading-relaxed">
            This Privacy Policy explains how the Student Learning Performance Analysis System
            (StudentMetrics) collects, uses, stores, and protects academic and account information
            across our web and Android applications.
          </p>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-ink">1. Information we collect</h2>
            <ul className="list-disc pl-5 text-sm text-ink-secondary space-y-1.5">
              <li>
                <strong className="text-ink">Account details:</strong> Full name, institutional email address,
                role (Admin, Lecturer, or Student), USN / roll identifier, semester, and section.
              </li>
              <li>
                <strong className="text-ink">Academic records:</strong> Subject-wise attendance logs,
                assessment marks, online test attempts, timetable schedules, and learning category
                classifications (Fast, Average, or Slow Learner).
              </li>
              <li>
                <strong className="text-ink">Uploaded files:</strong> Study proof submissions (PDFs,
                assignment scans, or study photos) uploaded by students and study materials uploaded by
                lecturers or administrators.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-ink">2. How information is used</h2>
            <ul className="list-disc pl-5 text-sm text-ink-secondary space-y-1.5">
              <li>Authenticate users into role-specific portals (Admin, Lecturer, or Student).</li>
              <li>Compute subject attendance percentages, online test scores, and performance analytics.</li>
              <li>Provide enrolled-subject study materials, question papers, and verification workflows.</li>
              <li>We do not sell, rent, or trade user data to third-party advertisers.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-ink">3. Security and access control</h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Passwords are stored using PBKDF2-HMAC-SHA256 hashing. API requests run over HTTPS with
              role-based access control so students only view their own records and authorized materials,
              while lecturers only access their assigned subjects and sections.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-ink">4. Data deletion and support</h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Users who wish to review, update, or request deletion of their account or uploaded proofs
              can contact{' '}
              <a href="mailto:admin@studentmetrics.edu" className="text-brand font-medium hover:underline">
                admin@studentmetrics.edu
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}

export default PrivacyPolicy;
