import axios from 'axios';

// Connect to FastAPI backend across local dev, Render all-in-one, and Vercel deployments
const resolveApiBase = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (typeof window !== 'undefined') {
    const { hostname: host, protocol, port } = window.location;
    if (host.endsWith('onrender.com')) {
      return '/api';
    }
    // Native Capacitor APK / standalone HTTPS wrapper (https://localhost, capacitor://, or Vercel)
    const isCapacitorNative =
      Boolean(window.Capacitor?.isNativePlatform?.()) ||
      protocol === 'capacitor:' ||
      protocol === 'file:' ||
      (host === 'localhost' && !port);
    if (host.endsWith('vercel.app') || isCapacitorNative) {
      return 'https://student-mini-project-llpm.onrender.com/api';
    }
  }
  return 'http://127.0.0.1:8000/api';
};

const API_BASE = resolveApiBase();
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export const resolveFileUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${BACKEND_ORIGIN}${normalized}`;
};

export const resolveExternalPdfUrls = (url) => {
  if (!url) return { previewUrl: '', downloadUrl: '' };
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (driveMatch && driveMatch[1]) {
    const fileId = driveMatch[1];
    return {
      previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
    };
  }
  const resolved = resolveFileUrl(url);
  return { previewUrl: resolved, downloadUrl: resolved };
};

export const getMaterialFileUrl = (materialId, download = false) =>
  `${API_BASE}/materials/${materialId}/file${download ? '?download=true' : ''}`;

export const getPaperFileUrl = (paperId, download = false) =>
  `${API_BASE}/papers/${paperId}/file${download ? '?download=true' : ''}`;

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

// Attach JWT token to all requests if stored
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ====================================================
// 1. AUTHENTICATION SERVICE
// ====================================================
export const AuthService = {
  login: async (email, password, rememberMe = false) => {
    const res = await api.post('/auth/login', {
      email,
      password,
      remember_me: rememberMe,
    });
    return res.data;
  },

  register: async (payload) => {
    const res = await api.post('/auth/register', payload);
    return res.data;
  },

  forgotPassword: async (email) => {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data;
  },

  resetPassword: async (token, newPassword) => {
    const res = await api.post('/auth/reset-password', {
      token,
      new_password: newPassword,
    });
    return res.data;
  },

  getDemoStatus: async () => {
    const res = await api.get('/auth/demo-status');
    return res.data;
  },

  demoLogin: async (role, email, usn) => {
    const res = await api.post('/auth/demo-login', { role, email, usn });
    return res.data;
  },

  googleLogin: async (payload) => {
    const res = await api.post('/auth/google', payload);
    return res.data;
  },

  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },

  getDemoAccounts: async () => {
    const res = await api.get('/auth/demo-accounts');
    return res.data;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  },
};

// ====================================================
// 2. FILE UPLOAD SERVICE
// ====================================================
export const UploadService = {
  uploadFile: async (file, folder = 'general') => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post(`/upload?folder=${encodeURIComponent(folder)}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data; // { url: "/uploads/...", filename: "..." }
  },
};

// ====================================================
// 2b. LEARNING RESOURCES SERVICE (REAL PDF VIEW & DOWNLOAD)
// ====================================================
const _parseBlobErrorMessage = async (err, fallbackMsg) => {
  if (err?.response?.data instanceof Blob) {
    try {
      const text = await err.response.data.text();
      const parsed = JSON.parse(text);
      if (parsed?.detail) return parsed.detail;
    } catch {
      // ignore non-JSON blob error body
    }
  }
  if (err?.response?.data?.detail) return err.response.data.detail;
  if (err?.code === 'ERR_NETWORK' || !err?.response) {
    return 'Server connection failed. Please ensure the backend server is running.';
  }
  return fallbackMsg;
};

export const ResourceService = {
  list: async (params = {}) => {
    const res = await api.get('/resources', { params });
    return res.data;
  },

  getOne: async (resourceId) => {
    const res = await api.get(`/resources/${resourceId}`);
    return res.data;
  },

  fetchPdfBlob: async (resourceId, mode = 'view') => {
    try {
      const res = await api.get(`/resources/${resourceId}/${mode}`, {
        responseType: 'blob',
        timeout: 60000,
      });
      const blob = res.data;
      if (!blob || blob.size === 0) {
        throw new Error('File is unavailable or empty.');
      }
      if (blob.type && !blob.type.includes('pdf') && !blob.type.includes('octet-stream')) {
        try {
          const text = await blob.text();
          const parsed = JSON.parse(text);
          if (parsed?.detail) throw new Error(parsed.detail);
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message) throw parseErr;
        }
        throw new Error('Invalid PDF file returned by server.');
      }
      return blob;
    } catch (err) {
      const msg = await _parseBlobErrorMessage(
        err,
        err?.message || (mode === 'download' ? 'Download failed.' : 'Failed to open PDF.')
      );
      throw new Error(msg);
    }
  },

  triggerPdfDownload: async (resource) => {
    const blob = await ResourceService.fetchPdfBlob(resource.id, 'download');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = resource.original_filename || `${resource.title || 'resource'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  },

  upload: async (formData) => {
    const res = await api.post('/resources/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
    return res.data;
  },

  updateWithFile: async (resourceId, formData) => {
    const res = await api.put(`/resources/${resourceId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
    return res.data;
  },

  updateMetadata: async (resourceId, payload) => {
    const res = await api.put(`/resources/${resourceId}`, payload);
    return res.data;
  },

  remove: async (resourceId) => {
    const res = await api.delete(`/resources/${resourceId}`);
    return res.data;
  },
};

// ====================================================
// 3. ADMIN PORTAL SERVICE
// ====================================================
export const AdminService = {
  getDashboard: async () => {
    const res = await api.get('/admin/dashboard');
    return res.data;
  },

  getLecturers: async () => {
    const res = await api.get('/admin/lecturers');
    return res.data;
  },

  getLecturerDetail: async (id) => {
    const res = await api.get(`/admin/lecturers/${id}`);
    return res.data;
  },

  createLecturer: async (data) => {
    const res = await api.post('/admin/lecturers', data);
    return res.data;
  },

  updateLecturer: async (id, data) => {
    const res = await api.put(`/admin/lecturers/${id}`, data);
    return res.data;
  },

  verifyLecturer: async (id, action) => {
    const res = await api.post(`/admin/lecturers/${id}/verify`, { action });
    return res.data;
  },

  getSectionAnalytics: async (section) => {
    const res = await api.get(`/admin/sections/${section}`);
    return res.data;
  },

  getMaterials: async () => {
    const res = await api.get('/admin/materials');
    return res.data;
  },

  createMaterial: async (data) => {
    const res = await api.post('/admin/materials', data);
    return res.data;
  },

  updateMaterial: async (id, data) => {
    const res = await api.put(`/admin/materials/${id}`, data);
    return res.data;
  },

  deleteMaterial: async (id) => {
    const res = await api.delete(`/admin/materials/${id}`);
    return res.data;
  },

  getTimetable: async (params = {}) => {
    const res = await api.get('/admin/timetable', { params });
    return res.data;
  },

  createTimetableSlot: async (data) => {
    const res = await api.post('/admin/timetable', data);
    return res.data;
  },

  updateTimetableSlot: async (id, data) => {
    const res = await api.put(`/admin/timetable/${id}`, data);
    return res.data;
  },

  deleteTimetableSlot: async (id) => {
    const res = await api.delete(`/admin/timetable/${id}`);
    return res.data;
  },

  getAttendance: async (params = {}) => {
    const res = await api.get('/admin/attendance', { params });
    return res.data;
  },

  markAttendance: async (data) => {
    const res = await api.post('/admin/attendance', data);
    return res.data;
  },
};

// ====================================================
// 4. LECTURER PORTAL SERVICE
// ====================================================
export const LecturerService = {
  getDashboard: async () => {
    const res = await api.get('/lecturer/dashboard');
    return res.data;
  },

  // Clickable Fast, Average, Slow cards student listings
  getLearnerClassification: async (params = {}) => {
    const res = await api.get('/lecturer/learner-classification', { params });
    return res.data;
  },

  getAssignedClasses: async () => {
    const res = await api.get('/lecturer/assigned-classes');
    return res.data;
  },

  getStudents: async (params = {}) => {
    const res = await api.get('/lecturer/students', { params });
    return res.data;
  },

  saveMarks: async (data) => {
    const res = await api.post('/lecturer/marks', null, { params: data });
    return res.data;
  },

  getProofs: async (params = {}) => {
    const res = await api.get('/lecturer/proofs', { params });
    return res.data;
  },

  verifyProof: async (id, data) => {
    const res = await api.put(`/lecturer/proofs/${id}/verify`, data);
    return res.data;
  },

  getMaterials: async () => {
    const res = await api.get('/lecturer/materials');
    return res.data;
  },

  createMaterial: async (data) => {
    const res = await api.post('/lecturer/materials', data);
    return res.data;
  },

  updateMaterial: async (id, data) => {
    const res = await api.put(`/lecturer/materials/${id}`, data);
    return res.data;
  },

  deleteMaterial: async (id) => {
    const res = await api.delete(`/lecturer/materials/${id}`);
    return res.data;
  },

  getTests: async () => {
    const res = await api.get('/lecturer/tests');
    return res.data;
  },

  createTest: async (data) => {
    const res = await api.post('/lecturer/tests', data);
    return res.data;
  },

  deleteTest: async (id) => {
    const res = await api.delete(`/lecturer/tests/${id}`);
    return res.data;
  },

  getTimetable: async () => {
    const res = await api.get('/lecturer/timetable');
    return res.data;
  },

  getStudyTimetables: async (params = {}) => {
    const res = await api.get('/lecturer/study-timetables', { params });
    return res.data;
  },

  createStudyTimetable: async (data) => {
    const res = await api.post('/lecturer/study-timetables', data);
    return res.data;
  },

  updateStudyTimetable: async (id, data) => {
    const res = await api.put(`/lecturer/study-timetables/${id}`, data);
    return res.data;
  },

  deleteStudyTimetable: async (id) => {
    const res = await api.delete(`/lecturer/study-timetables/${id}`);
    return res.data;
  },

  getAssignments: async (params = {}) => {
    const res = await api.get('/lecturer/assignments', { params });
    return res.data;
  },

  createAssignment: async (data) => {
    const res = await api.post('/lecturer/assignments', data);
    return res.data;
  },

  deleteAssignment: async (id) => {
    const res = await api.delete(`/lecturer/assignments/${id}`);
    return res.data;
  },

  getAssignmentSubmissions: async (assignmentId) => {
    const res = await api.get(`/lecturer/assignments/${assignmentId}/submissions`);
    return res.data;
  },

  getAssignmentsTracker: async (params = {}) => {
    const res = await api.get('/lecturer/assignments/tracker', { params });
    return res.data;
  },

  gradeAssignmentSubmission: async (submissionId, data) => {
    const res = await api.put(`/lecturer/assignments/submissions/${submissionId}/grade`, data);
    return res.data;
  },

  getAttendanceRoster: async (params = {}) => {
    const res = await api.get('/lecturer/attendance/roster', { params });
    return res.data;
  },

  markAttendance: async (data) => {
    const res = await api.post('/lecturer/attendance', data);
    return res.data;
  },

  getAttendance: async (params = {}) => {
    const res = await api.get('/lecturer/attendance', { params });
    return res.data;
  },
};

// ====================================================
// 5. STUDENT PORTAL SERVICE (NEW & EXTENDED)
// ====================================================
export const StudentPortalService = {
  getDashboard: async () => {
    const res = await api.get('/student/dashboard');
    return res.data;
  },

  getTests: async (params = {}) => {
    const res = await api.get('/student/tests', { params });
    return res.data;
  },

  getTestHistory: async (params = {}) => {
    const res = await api.get('/student/tests/history', { params });
    return res.data;
  },

  getTestDetails: async (testId) => {
    const res = await api.get(`/student/tests/${testId}`);
    return res.data;
  },

  submitTest: async (testId, answers) => {
    const res = await api.post(`/student/tests/${testId}/submit`, { answers });
    return res.data;
  },

  getTestResults: async (testId) => {
    const res = await api.get(`/student/tests/${testId}/results`);
    return res.data;
  },

  getProofs: async () => {
    const res = await api.get('/student/proofs');
    return res.data;
  },

  submitProof: async (data) => {
    const res = await api.post('/student/proofs', data);
    return res.data;
  },

  resubmitProof: async (proofId, data) => {
    const res = await api.put(`/student/proofs/${proofId}`, data);
    return res.data;
  },

  getMaterials: async (params = {}) => {
    const res = await api.get('/student/materials', { params });
    return res.data;
  },

  getPreviousPapers: async (params = {}) => {
    const res = await api.get('/student/previous-papers', { params });
    return res.data;
  },

  getTimetable: async () => {
    const res = await api.get('/student/timetable');
    return res.data;
  },

  getStudyTimetables: async (params = {}) => {
    const res = await api.get('/student/study-timetables', { params });
    return res.data;
  },

  getAssignments: async (params = {}) => {
    const res = await api.get('/student/assignments', { params });
    return res.data;
  },

  submitAssignment: async (assignmentId, data) => {
    const res = await api.post(`/student/assignments/${assignmentId}/submit`, data);
    return res.data;
  },

  getAttendance: async (params = {}) => {
    const res = await api.get('/student/attendance', { params });
    return res.data;
  },

  getPrivateReportCard: async () => {
    const res = await api.get('/student/report-card');
    return res.data;
  },
};

// ====================================================
// 6. CORE STUDENT MANAGEMENT SERVICE (PRESERVED)
// ====================================================
export const DEFAULT_VTU_SUBJECTS = [
  { id: 4, code: 'BCS501', name: 'Software Engineering & Project Management' },
  { id: 2, code: 'BCS502', name: 'Computer Networks' },
  { id: 1, code: 'BCS503', name: 'Theory of Computation' },
  { id: 6, code: 'BCSL504', name: 'Web Technology Lab' },
  { id: 7, code: 'BCS515x', name: 'Professional Elective Course' },
  { id: 8, code: 'BCS586', name: 'Mini Project' },
  { id: 3, code: 'BRMK557', name: 'Research Methodology and IPR' },
  { id: 5, code: 'BCS508', name: 'Environmental Studies and E-waste Management' },
  { id: 9, code: 'BNSK559', name: 'NSS / Physical Education / Yoga' },
];

export const StudentService = {
  // Academic subjects
  getSubjects: async () => {
    const res = await api.get('/subjects');
    return res.data;
  },

  // Dashboard
  getDashboard: async () => {
    const res = await api.get('/dashboard');
    return res.data;
  },

  // Students list with search, filter, sort & pagination
  getStudents: async (params = {}) => {
    const res = await api.get('/students', { params });
    return res.data;
  },

  // Single student details
  getStudent: async (id) => {
    const res = await api.get(`/students/${id}`);
    return res.data;
  },

  // Create student
  createStudent: async (data) => {
    const res = await api.post('/students', data);
    return res.data;
  },

  // Update student
  updateStudent: async (id, data) => {
    const res = await api.put(`/students/${id}`, data);
    return res.data;
  },

  // Delete student
  deleteStudent: async (id) => {
    const res = await api.delete(`/students/${id}`);
    return res.data;
  },

  // Analytics
  getAnalytics: async () => {
    const res = await api.get('/analytics');
    return res.data;
  },

  // Detailed printable student report
  getReport: async (id) => {
    const res = await api.get(`/reports/${id}`);
    return res.data;
  },

  // CSV Import
  importCSV: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/import-csv', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  // URLs for direct export/download
  getExportCSVUrl: () => `${API_BASE}/export-csv`,
  getSampleCSVUrl: () => `${API_BASE}/sample-csv`,

  // Reset database with fresh 180 seed records
  resetSampleData: async () => {
    const res = await api.post('/reset-sample-data');
    return res.data;
  },
};

export default api;
