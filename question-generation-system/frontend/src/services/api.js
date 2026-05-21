/**
 * services/api.js
 * Axios clients pointing to the STANDALONE QGS backend (port 8500).
 * No dependency on the main Proctor360 backend.
 */
import axios from "axios";

const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8500";

// Single axios instance — all QGS routes live on one backend
export const api = axios.create({ baseURL: `${BASE}/api` });

// ── Token storage keys ────────────────────────────────────────────────────
const ADMIN_KEY   = "qgs_admin_token";
const STUDENT_KEY = "qgs_student_token";

function decodeJwt(token) {
  try {
    const b64 = token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
    return JSON.parse(atob(b64 + "=".repeat((4 - b64.length % 4) % 4)));
  } catch { return null; }
}

function isValid(token) {
  if (!token) return false;
  const p = decodeJwt(token);
  return p && p.exp && p.exp > Date.now() / 1000 + 10;
}

export function setAdminToken(token) {
  if (token) { localStorage.setItem(ADMIN_KEY, token); api.defaults.headers.common.Authorization = `Bearer ${token}`; }
  else       { localStorage.removeItem(ADMIN_KEY); delete api.defaults.headers.common.Authorization; }
}

export function getAdminToken() {
  const t = localStorage.getItem(ADMIN_KEY) || "";
  if (!isValid(t)) { localStorage.removeItem(ADMIN_KEY); return ""; }
  return t;
}

export function setStudentToken(token) {
  if (token) { localStorage.setItem(STUDENT_KEY, token); api.defaults.headers.common.Authorization = `Bearer ${token}`; }
  else       { localStorage.removeItem(STUDENT_KEY); delete api.defaults.headers.common.Authorization; }
}

export function getStudentToken() {
  const t = localStorage.getItem(STUDENT_KEY) || "";
  if (!isValid(t)) { localStorage.removeItem(STUDENT_KEY); return ""; }
  return t;
}

// ── 401 interceptor ───────────────────────────────────────────────────────
api.interceptors.response.use(r => r, err => {
  if (err?.response?.status === 401) {
    const role = decodeJwt(localStorage.getItem(ADMIN_KEY) || "")?.role;
    if (role === "admin") setAdminToken("");
    else setStudentToken("");
    window.dispatchEvent(new CustomEvent("qgs-unauthorized"));
  }
  return Promise.reject(err);
});

// ── Init from storage ─────────────────────────────────────────────────────
const at = getAdminToken();
const st = getStudentToken();
if (at) api.defaults.headers.common.Authorization = `Bearer ${at}`;
else if (st) api.defaults.headers.common.Authorization = `Bearer ${st}`;

// ── Auth ──────────────────────────────────────────────────────────────────
export const adminAuth = {
  login: (email, password) => api.post("/auth/admin/login", { email, password }),
};
export const studentAuth = {
  login:    (email, password) => api.post("/auth/student/login",    { email, password }),
  register: (email, password, full_name="") => api.post("/auth/student/register", { email, password, full_name }),
};

// ── Admin exam/question API ───────────────────────────────────────────────
export const examAPI = {
  listExams:     ()     => api.get("/admin/exams"),
  createExam:    (p)    => api.post("/admin/exams", p),
  autoGenerate:  (p)    => api.post("/admin/exams/auto-generate", p),
  terminateExam: (code) => api.post(`/admin/exams/${code}/terminate`),
  listQuestions: ()     => api.get("/admin/questions"),
  bulkUpload:    (qs)   => api.post("/admin/questions/bulk", { questions: qs }),
  uploadCSV:     (file) => { const fd = new FormData(); fd.append("file", file); return api.post("/admin/questions/upload-csv", fd); },
  uploadPDF:     (file) => { const fd = new FormData(); fd.append("file", file); return api.post("/admin/questions/upload-pdf", fd); },
};

// ── Student exam API ──────────────────────────────────────────────────────
export const studentExamAPI = {
  available:  ()       => api.get("/student/exams/available"),
  questions:  (code)   => api.get(`/student/exams/${code}/questions`),
  start:      (p)      => api.post("/student/exams/start", p),
  submit:     (sid)    => api.post(`/student/exams/submit/${sid}`, {}),
  saveAnswer: (p)      => api.post("/student/exams/answer", p),
  answers:    (sid)    => api.get(`/student/exams/answers/${sid}`),
  dashboard:  ()       => api.get("/student/exams/dashboard"),
};
