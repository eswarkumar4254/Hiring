/**
 * App.jsx — Root router for QGS standalone frontend.
 *
 * Routes:
 *   /                      → redirect to /admin/login
 *   /admin/login           → AdminLoginPage
 *   /admin/*               → AdminLayout (protected)
 *   /student/login         → StudentLoginPage
 *   /student/*             → StudentLayout (protected)
 */
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { AdminAuthProvider, StudentAuthProvider, useAdminAuth, useStudentAuth } from "./hooks/useAuth";
import { Sidebar } from "./components/shared/Sidebar";
import { Topbar } from "./components/shared/ui";

import LoginPage        from "./pages/auth/LoginPage";
import GeneratePage     from "./pages/admin/GeneratePage";
import DesignPage       from "./pages/admin/DesignPage";
import ExamsPage        from "./pages/admin/ExamsPage";
import QuestionsPage    from "./pages/admin/QuestionsPage";
import DashboardPage    from "./pages/student/DashboardPage";
import StudentExamPage  from "./pages/student/ExamPage";

// ── Page titles ──────────────────────────────────────────────
const ADMIN_TITLES = {
  "/admin/generate":  { title:"MCQ Generator",  sub:"AI-powered question generation" },
  "/admin/design":    { title:"Design Exam",    sub:"Interactive manual question builder & AI distractor generation" },
  "/admin/upload":    { title:"Bulk Upload",     sub:"Import questions from CSV or PDF" },
  "/admin/questions": { title:"Question Bank",   sub:"Browse and manage all questions" },
  "/admin/exams":     { title:"Exams",           sub:"Manage and monitor exams" },
  "/admin/settings":  { title:"Configuration",   sub:"System settings" },
};

const STUDENT_TITLES = {
  "/student/dashboard": { title:"My Dashboard", sub:"Assigned and attempted exams" },
  "/student/exam":      { title:"Take Exam",    sub:"Start or continue your exam" },
  "/student/results":   { title:"My Results",   sub:"Past performance summary" },
};

// ── Admin layout ─────────────────────────────────────────────
function AdminLayout({ children }) {
  const { isAuthed, logout } = useAdminAuth();
  const navigate = useNavigate();
  const path = window.location.pathname;
  const meta = ADMIN_TITLES[path] || { title:"Admin", sub:"" };

  if (!isAuthed) return <Navigate to="/admin/login" replace />;
  return (
    <div className="app-layout">
      <Sidebar role="admin" onLogout={() => { logout(); navigate("/admin/login"); }} />
      <div className="main-content">
        <Topbar title={meta.title} subtitle={meta.sub} />
        {children}
      </div>
    </div>
  );
}

// ── Student layout ────────────────────────────────────────────
function StudentLayout({ children }) {
  const { isAuthed, logout, email } = useStudentAuth();
  const navigate = useNavigate();
  const path = window.location.pathname;
  const meta = STUDENT_TITLES[path] || { title:"Student Portal", sub:"" };

  if (!isAuthed) return <Navigate to="/student/login" replace />;
  return (
    <div className="app-layout">
      <Sidebar role="student" onLogout={() => { logout(); navigate("/student/login"); }} />
      <div className="main-content">
        <Topbar
          title={meta.title}
          subtitle={meta.sub}
          actions={<div style={{ fontSize:"0.78rem", color:"var(--text-muted)" }}>{email}</div>}
        />
        {children}
      </div>
    </div>
  );
}

// ── Settings placeholder ──────────────────────────────────────
function SettingsPage() {
  return (
    <div className="page-wrapper">
      <h2>Configuration</h2>
      <div className="card" style={{ padding:"1.5rem", marginTop:"1.25rem" }}>
        <p style={{ fontSize:"0.85rem" }}>
          Set <code>VITE_API_BASE_URL</code>, <code>VITE_GROQ_API_KEY</code>, and optionally <code>VITE_GROQ_API_KEYS</code> in your <code>.env</code> file.
        </p>
        <pre style={{ marginTop:"1rem", padding:"1rem", background:"rgba(255,255,255,0.04)", borderRadius:8, fontSize:"0.8rem", overflowX:"auto" }}>
{`VITE_API_BASE_URL=http://localhost:8000
VITE_GROQ_API_KEY=gsk_...
VITE_GROQ_API_KEYS=gsk_key1,gsk_key2`}
        </pre>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────
export default function App() {
  return (
    <AdminAuthProvider>
      <StudentAuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/admin/login" replace />} />

          {/* Admin auth */}
          <Route path="/admin/login"  element={<LoginPage role="admin" />} />

          {/* Admin protected */}
          <Route path="/admin/generate"  element={<AdminLayout><GeneratePage /></AdminLayout>} />
          <Route path="/admin/design"    element={<AdminLayout><DesignPage /></AdminLayout>} />
          <Route path="/admin/questions" element={<AdminLayout><QuestionsPage /></AdminLayout>} />
          <Route path="/admin/exams"     element={<AdminLayout><ExamsPage /></AdminLayout>} />
          <Route path="/admin/upload"    element={<AdminLayout><QuestionsPage /></AdminLayout>} />
          <Route path="/admin/settings"  element={<AdminLayout><SettingsPage /></AdminLayout>} />

          {/* Student auth */}
          <Route path="/student/login"    element={<LoginPage role="student" />} />

          {/* Student protected */}
          <Route path="/student/dashboard" element={<StudentLayout><DashboardPage /></StudentLayout>} />
          <Route path="/student/exam"      element={<StudentLayout><StudentExamPage /></StudentLayout>} />
          <Route path="/student/results"   element={<StudentLayout><DashboardPage /></StudentLayout>} />

          {/* 404 fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </StudentAuthProvider>
    </AdminAuthProvider>
  );
}
