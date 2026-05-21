/**
 * hooks/useAuth.jsx
 * Shared authentication state for admin and student portals.
 */
import { createContext, useContext, useEffect, useState } from "react";
import { adminAuth, studentAuth, setAdminToken, setStudentToken, getAdminToken, getStudentToken } from "../services/api";

// ── Admin Auth Context ─────────────────────────────────────────────────────
const AdminAuthCtx = createContext(null);
export function AdminAuthProvider({ children }) {
  const [token, setToken] = useState(() => getAdminToken());
  const [role, setRole]   = useState("admin");

  useEffect(() => {
    const h = () => { setToken(""); };
    window.addEventListener("qgs-admin-401", h);
    return () => window.removeEventListener("qgs-admin-401", h);
  }, []);

  const login = async (email, password) => {
    const res = await adminAuth.login(email, password);
    const t = res.data?.access_token || res.data?.token || "";
    setAdminToken(t);
    setToken(t);
    return res.data;
  };

  const logout = () => { setAdminToken(""); setToken(""); };

  return (
    <AdminAuthCtx.Provider value={{ token, role, login, logout, isAuthed: Boolean(token) }}>
      {children}
    </AdminAuthCtx.Provider>
  );
}
export const useAdminAuth = () => useContext(AdminAuthCtx);

// ── Student Auth Context ───────────────────────────────────────────────────
const StudentAuthCtx = createContext(null);
export function StudentAuthProvider({ children }) {
  const [token, setToken]   = useState(() => getStudentToken());
  const [email, setEmail]   = useState(() => localStorage.getItem("qgs_student_email") || "");

  useEffect(() => {
    const h = () => { setToken(""); setEmail(""); };
    window.addEventListener("qgs-student-401", h);
    return () => window.removeEventListener("qgs-student-401", h);
  }, []);

  const login = async (emailVal, password) => {
    const res = await studentAuth.login(emailVal, password);
    const t = res.data?.access_token || res.data?.token || "";
    setStudentToken(t);
    setToken(t);
    localStorage.setItem("qgs_student_email", emailVal);
    setEmail(emailVal);
    return res.data;
  };

  const logout = () => {
    setStudentToken(""); setToken(""); setEmail("");
    localStorage.removeItem("qgs_student_email");
  };

  return (
    <StudentAuthCtx.Provider value={{ token, email, login, logout, isAuthed: Boolean(token) }}>
      {children}
    </StudentAuthCtx.Provider>
  );
}
export const useStudentAuth = () => useContext(StudentAuthCtx);
