# Student Learning Performance Analysis System — Full Stack Application

This directory contains the core source code and deployment config for the **Student Learning Performance Analysis System** (VTU V Semester B.E. CSE):

- **`backend/`**: FastAPI Python server, SQLAlchemy 2.0 models (PostgreSQL / SQLite fallback), PBKDF2 authentication & RBAC, persistent study PDFs (`uploads/materials/`, `uploads/papers/`), direct PDF streaming proxy (`/api/materials/{id}/file`, `/api/papers/{id}/file`), Mon–Sat timetable, attendance tracking, subject-specific online MCQ tests, and analytics endpoints.
- **`frontend/`**: React 18, Vite, Tailwind CSS (White & Gradient Pink theme), Recharts, custom searchable dropdowns (`CustomSelect`), PDF viewer (`PdfPreviewModal`), and Role-Based Access Control layouts across Admin, Lecturer, and Student portals.
- **1-Click Portal Access (`/login`)**: Direct login buttons for **Student**, **Teacher**, and **Admin** alongside standard email/password authentication.
- **Android Mobile App (`StudentMetrics.apk`)**: [Direct APK Download](https://github.com/hemanths272006-lgtm/student-mini-project/releases/latest/download/StudentMetrics.apk) | [Live Web App](https://student-mini-project.vercel.app)

Please refer to the root [README.md](../README.md) for architecture diagrams, credentials, Android APK install steps, and live URLs.

---

## 🚀 Quick Execution Commands

### 1. Backend Server
```powershell
cd backend
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
- API URL: [http://127.0.0.1:8000](http://127.0.0.1:8000)
- Swagger Docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 2. Frontend Server
```powershell
cd frontend
npm.cmd run dev
```
- App URL: [http://localhost:5173](http://localhost:5173)
