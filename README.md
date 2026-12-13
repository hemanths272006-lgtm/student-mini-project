# Student Learning Performance Analysis System

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React 18](https://img.shields.io/badge/Frontend-React%2018%20+%20Vite-61DAFB?style=flat&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%20%2F%20SQLite-003B57?style=flat&logo=postgresql)](https://www.postgresql.org/)
[![Android APK](https://img.shields.io/badge/Android%20APK-Download%20StudentMetrics.apk-ec4899?style=flat&logo=android)](https://github.com/hemanths272006-lgtm/student-mini-project/releases/latest/download/StudentMetrics.apk)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A complete, full-stack Academic Management & Student Learning Performance Analysis System built for VTU V Semester B.E. CSE featuring a **White & Gradient Pink Academic UI**, **Three Dedicated Portals (Admin, Lecturer, Student)**, **Individual Login Accounts with Salted PBKDF2 Password Hashing & JWT Sessions**, **1-Click Direct Portal Access (`Student`, `Teacher`, `Admin`)**, **Integrated BCS501 Study PDFs**, **Mon–Sat Weekly Timetable**, **Subject-Specific Online MCQ Tests**, **Subject-Wise Attendance Management**, **Study Proof Verification & Resubmission**, and **Automated Learner Classification** for 180+ students across Sections A, B, and C.

- **Live Web App (Vercel)**: [https://student-mini-project.vercel.app](https://student-mini-project.vercel.app)
- **Live Backend API (Render)**: [https://student-mini-project-llpm.onrender.com](https://student-mini-project-llpm.onrender.com)
- **Download Android App (`StudentMetrics.apk`)**: [Direct APK Download](https://github.com/hemanths272006-lgtm/student-mini-project/releases/latest/download/StudentMetrics.apk) ([All Android Releases & `.aab`](https://github.com/hemanths272006-lgtm/student-mini-project/releases/tag/android-latest))
- **Privacy Policy**: [https://student-mini-project.vercel.app/privacy-policy](https://student-mini-project.vercel.app/privacy-policy)

---

## 🎨 UI/UX & Authentication System

* **White & Gradient Pink Academic Design**: Clean light workspace aesthetic (`bg-white`, `pink-50/90`, `rose-500` gradient accents, `rounded-2xl` cards, custom searchable dropdowns via `CustomSelect.jsx`, and role profile menu via `ProfileDropdown.jsx`).
* **Welcome Screen (`/welcome`)**: Project branding, "Track Your Learning. Improve Your Future." tagline, and portal entry actions.
* **Login Screen (`/login`)**: Email & password inputs, password visibility toggle, Remember Me checkbox (30-day token), Google sign-in option, and **1-Click Direct Portal Access** buttons for **Student**, **Teacher**, and **Admin**.
* **Registration Screen (`/register`)**: Student & Lecturer account registration with USN, Section selector, password strength indicator, and duplicate email prevention (Admin self-registration blocked).
* **Password Recovery (`/forgot-password` & `/reset-password`)**: Time-limited 1-hour secure reset tokens stored on the `users` table.

### 🔑 Authentication API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new Student or Lecturer account in database with salted PBKDF2 hash |
| `POST` | `/api/auth/login` | Authenticate with email & password, returns JWT token & sets HttpOnly cookie |
| `GET` | `/api/auth/me` | Fetch authenticated user profile and linked role details |
| `POST` | `/api/auth/logout` | Clear session and HttpOnly authentication cookie |
| `POST` | `/api/auth/forgot-password` | Generate secure time-limited reset token in database |
| `POST` | `/api/auth/reset-password` | Validate token and securely update password |
| `POST` | `/api/auth/google` | Google OAuth 2.0 login and registration |
| `POST` | `/api/auth/demo-login` | 1-Click instant access for Admin, Lecturer, and Student evaluation |

---

## 🏛️ System Architecture: Three Dedicated Portals

```mermaid
flowchart TD
    Login["🔐 Institutional Login (Google OAuth 2.0 / 1-Click Role Login)"]
    Login -->|Role: Admin| AdminPortal["🛡️ Admin Portal (/admin)"]
    Login -->|Role: Lecturer| LecturerPortal["👨‍🏫 Lecturer Portal (/lecturer)"]
    Login -->|Role: Student| StudentPortal["🎓 Student Portal (/student)"]
    
    subgraph AdminPortal["1. Admin Portal"]
        A1["Executive Academic Dashboard & Institutional KPIs"]
        A2["Faculty Verification & Subject/Section Assignments"]
        A3["Section A, B, C & Institution-Wide Attendance"]
        A4["Master Mon-Sat Timetable & Study Material Manager"]
    end

    subgraph LecturerPortal["2. Lecturer Portal"]
        L1["Clickable Fast, Average, Slow Category Cards"]
        L2["Sortable Student Analytics Table & CSV Export"]
        L3["Continuous Assessment Marks & Subject Attendance"]
        L4["Verify Study Proofs with Inline Preview & Feedback"]
        L5["Publish Subject-Specific Online MCQ Tests"]
        L6["Upload & Manage Subject Study PDFs + Teaching Timetable"]
    end

    subgraph StudentPortal["3. Student Portal"]
        S1["Personalized Dashboard & Low-Attendance Warnings"]
        S2["Subject-Specific Online MCQ Tests & Attempt History"]
        S3["Upload & Resubmit Study Proofs (Photos/PDFs)"]
        S4["Module Study PDFs (Direct Preview/Download) & VTU PYQs"]
        S5["Mon-Sat Weekly Timetable & Subject Attendance"]
        S6["Official Private Report Card (Print-Ready)"]
    end
```

---

## 🌟 Key Upgrades & Features

### 1. 🔐 Authentication & Individual Accounts
* **Individual Logins for Every User**: Single primary Admin, 6 seeded Faculty accounts scoped to their assigned subjects/sections, and individual student logins (`<usn.lower()>@studentmetrics.edu`) preventing cross-student data leaks.
* **1-Click Direct Portal Access (`/login`)**: Switch immediately into **Student**, **Teacher**, or **Admin** dashboards right from the login card via `/api/auth/demo-login`.
* **Role-Based Access Control (RBAC)**: Protected routes (`ProtectedRoute.jsx`) and server-side dependency checks (`require_roles`) isolate Admin, Lecturer, and Student endpoints.

---

### 2. 🛡️ Admin Portal (`/admin`)
* **Executive Oversight Dashboard**: Institutional KPIs across 180+ students, learner classification counts, average attendance, and pending proof/lecturer verifications.
* **1-Click Lecturer Profile & Assignments**: Inspect faculty profiles (`GET /api/admin/lecturers/{id}`), verify/activate lecturers, and manage subject/section allocations.
* **Master Mon–Sat Timetable Management**: Full CRUD management of Period 1–6, Morning Break, and Lunch Break slots across sections.
* **Institution-Wide Attendance & Study Materials**: View section/subject attendance analytics and manage all uploaded PDFs, textbooks, and notes.

---

### 3. 👨‍🏫 Lecturer Portal (`/lecturer`)
* **Assigned-Subject Scoping**: Faculty manage only their assigned VTU subjects (`BCS501`, `BCS502`, `BCS503`, `BCSL504`, `BRMK557`, `BCS508`, `BCS515x`, `BCS586`) and sections.
* **Student Attendance Management**: Record daily **Present**, **Absent**, and **On Duty** statuses with duplicate session protection (`409 Conflict`), automatic student attendance recalculation, and Daily/Weekly/Monthly views.
* **Marks & Learner Classification**: Clickable Fast ($\ge 75\%$), Average ($50\%\text{–}74\%$), and Slow ($<50\%$) learner cohorts with search and CSV export.
* **Study Proof Verification Desk**: Inline PDF/image preview modal (`PdfPreviewModal`), mandatory rejection reason validation, and approval credit updates.
* **Subject-Specific Online MCQ Tests & Study Materials**: Publish tests per assigned subject and upload/update/delete module PDFs.

---

### 4. 🎓 Student Portal (`/student`)
* **Recommended Study Materials & Direct PDF Streaming**: Preview inline and download all **6 BCS501 Module 1–3 Notes & Pressman Textbook PDFs**, **27 VTUAdda Module 1–5 & Complete Notes PDFs** across VTU Sem-5 subjects (streamed directly via `/api/materials/{id}/file` with zero external login prompts), and **10 authentic VTU 2025/2024 Previous Year Question Papers** (`/api/papers/{id}/file`), filterable by Subject, Module, Material Type, and Search query.
* **Weekly Timetable (Mon–Sat)**: Responsive color-coded timetable grid with Morning Break and Lunch periods.
* **Subject Attendance Tracker**: Daily, Weekly, and Monthly subject-wise attendance stats with `<75%` low-attendance warnings.
* **Subject-Specific Online MCQ Tests**: Strict single-subject tests with live countdown timer, automatic grading (score, %, correct/incorrect counts), and multi-attempt history.
* **Study Proofs Upload & Resubmission**: Upload handwritten notes/PDFs, track `Pending`/`Verified`/`Rejected` statuses with lecturer feedback, and edit & resubmit rejected proofs.
* **Official Private Report Card**: Print-ready academic transcript and subject performance breakdown.

---

## 📊 Core Academic Logic & Formulas

### 1. Learner Classification Rules
$$\text{Fast Learner} \iff \text{Overall Average} \ge 75\%$$
$$\text{Average Learner} \iff 50\% \le \text{Overall Average} < 75\%$$
$$\text{Slow Learner} \iff \text{Overall Average} < 50\%$$

### 2. Learning Trend Detection
$$\Delta = \left(\frac{\text{Test 3} + \text{Test 4}}{2}\right) - \left(\frac{\text{Test 1} + \text{Test 2}}{2}\right)$$
* **Improving**: $\Delta > +2.0\%$
* **Declining**: $\Delta < -2.0\%$
* **Consistent**: $-2.0\% \le \Delta \le +2.0\%$

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts, React Router DOM v6, Axios, Lucide React Icons |
| **Backend** | Python 3.13, FastAPI, SQLAlchemy 2.0 (ORM), Pandas, NumPy, Pydantic v2 |
| **Database** | SQLite 3 (`students.db`) with relational integrity & foreign keys |
| **Authentication** | Google OAuth 2.0 & HMAC-SHA256 JWT Role-Based Access Control |

---

## 🚀 Quick Start Guide

### Prerequisites
* Python 3.9+ installed.
* Node.js (v18+) and npm installed.

---

### Option A: 1-Click Launchers (Windows)
Double-click any launcher in the project root:
* **`run_all.bat`**: Starts both Backend & Frontend servers and automatically launches the app in your browser!
* **`run_backend.bat`**: Starts the FastAPI backend server on `http://127.0.0.1:8000`.
* **`run_frontend.bat`**: Starts the React Vite frontend server on `http://localhost:5173`.

---

### Option B: Manual Command Line

#### 1. Start the Backend Server
```powershell
cd "student-metrics\backend"
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
* **API Home**: [http://127.0.0.1:8000](http://127.0.0.1:8000)
* **Swagger API Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

#### 2. Start the Frontend Server
In a new terminal window:
```powershell
cd "student-metrics\frontend"
npm.cmd run dev
```
*(Note: Use `npm.cmd run dev` on Windows PowerShell to prevent `npm.ps1` script execution policy errors).*

* **Application URL**: [http://localhost:5173](http://localhost:5173)

---

### 👤 Pre-Configured Test Accounts (Real Database Credentials)

| Role | Email | Password | Target Dashboard |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@studentmetrics.edu` | `admin123` | `/admin` (Dean of Academics) |
| **Lecturer** | `vikram.hegde@studentmetrics.edu` | `lecturer123` | `/lecturer` (Faculty of CS) |
| **Student** | `aarav.sharma@studentmetrics.edu` | `student123` | `/student` (USN: 1MS24CS001, Sec A) |

*You can also register a brand new Student or Lecturer account on `/register` or use the **1-Click Direct Portal Access** buttons (**Student**, **Teacher**, **Admin**) directly on the `/login` page.*

---

## 📱 Android App (`StudentMetrics.apk` & Play Store Bundle)

Install the native Android wrapper (`com.studentmetrics.vtu.app`, built automatically via Capacitor + GitHub Actions) directly on Android devices:

- **Direct APK Download**: [Download StudentMetrics.apk](https://github.com/hemanths272006-lgtm/student-mini-project/releases/latest/download/StudentMetrics.apk)
- **GitHub Releases (APK + Unsigned Play Store `.aab`)**: [android-latest release](https://github.com/hemanths272006-lgtm/student-mini-project/releases/tag/android-latest)
- **Privacy Policy URL**: [https://student-mini-project.vercel.app/privacy-policy](https://student-mini-project.vercel.app/privacy-policy)

1. Download **`StudentMetrics.apk`** on your Android phone (or tap **Download Android APK** on the `/welcome` or `/login` screen).
2. Open the downloaded file and allow **Install unknown apps** if prompted.
3. Launch **StudentMetrics** and sign in using any Admin, Lecturer, or Student account (or 1-Click Demo access).

---

## 📁 Project Structure

```text
student-mini-project/
├── run_all.bat                      # 1-Click start both servers + open browser
├── run_backend.bat                  # 1-Click start backend
├── run_frontend.bat                 # 1-Click start frontend
├── push_to_student_mini_project.bat # 1-Click sync to GitHub
├── .gitignore                       # Preserves committed PDFs & dist builds
├── README.md                        # Master project documentation
└── student-metrics/
    ├── backend/
    │   ├── main.py                  # FastAPI app, auto-migrations & direct PDF streaming proxy
    │   ├── material_utils.py        # Safe upload paths, metadata & canonical filenames
    │   ├── models.py                # SQLAlchemy DB models (Users, Students, Attendance, Timetable, Tests, Materials, Proofs)
    │   ├── schemas.py               # Pydantic v2 validation schemas
    │   ├── auth.py                  # PBKDF2 hashing, JWT tokens & role verification
    │   ├── analysis.py              # Learner classification & trend calculation algorithms
    │   ├── seed_portals.py          # Idempotent VTU V-Sem & portal seeding
    │   ├── database.py              # PostgreSQL (Supabase) + resilient SQLite fallback
    │   ├── uploads/
    │   │   ├── materials/           # Integrated BCS501 & VTU module PDFs
    │   │   ├── papers/              # 10 authentic VTU 2025/2024 Previous Year Question Papers
    │   │   └── proofs/              # Student study proof uploads
    │   └── routers/
    │       ├── auth_routes.py       # Login, register, demo-login & password reset
    │       ├── admin_routes.py      # Admin portal, timetable, attendance & lecturer profile APIs
    │       ├── lecturer_routes.py   # Lecturer portal, marks, attendance, proofs, materials & tests APIs
    │       └── student_routes.py    # Student portal, attendance, tests, materials, papers & proofs APIs
    └── frontend/
        ├── index.html
        ├── vite.config.js
        └── src/
            ├── App.jsx              # Main router with ProtectedRoute guards
            ├── context/
            │   └── AuthContext.jsx  # Authentication context & 1-click portal login
            ├── components/
            │   ├── AdminLayout.jsx  # Admin collapsible sidebar & header layout
            │   ├── LecturerLayout.jsx # Lecturer collapsible sidebar & header layout
            │   ├── StudentLayout.jsx# Student collapsible sidebar & header layout
            │   ├── CustomSelect.jsx # Accessible searchable custom dropdown
            │   ├── PdfPreviewModal.jsx # Inline PDF & image viewer modal
            │   ├── ProfileDropdown.jsx # Role badge, profile & sign-out menu
            │   ├── TimetableGrid.jsx# Responsive Mon–Sat college timetable grid
            │   └── ProtectedRoute.jsx # Role-Based Access Control gatekeeper
            ├── pages/
            │   ├── WelcomePage.jsx  # White & gradient pink landing page
            │   ├── LoginPage.jsx    # Email/password login + 1-Click Student/Teacher/Admin buttons
            │   ├── RegisterPage.jsx # Student/Lecturer self-registration
            │   ├── admin/           # AdminDashboard, Lecturers, Sections, Attendance, Timetable, Materials
            │   ├── lecturer/        # LecturerDashboard, Attendance, Timetable, Tests, Materials, Proofs, Classification, Marks
            │   └── student/         # StudentDashboard, Attendance, Timetable, Tests, Materials, Proofs, QuestionPapers, ReportCard
            └── services/
                └── api.js           # Axios API client & direct file URL helpers
```

---

## 📄 License
This project is open-source and developed as a college academic mini-project under the MIT License.
