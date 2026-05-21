/**
 * pages/auth/LoginPage.jsx
 * Shared login page — role toggled by `role` prop.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth, useStudentAuth } from "../../hooks/useAuth";

export default function LoginPage({ role = "admin" }) {
  const [email, setEmail]       = useState(role === "admin" ? "admin@qgs.local" : "");
  const [password, setPassword] = useState(role === "admin" ? "Admin123!" : "");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const adminAuth   = useAdminAuth();
  const studentAuth = useStudentAuth();
  const navigate    = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      if (role === "admin") {
        await adminAuth.login(email, password);
        navigate("/admin/generate");
      } else {
        await studentAuth.login(email, password);
        navigate("/student/dashboard");
      }
    } catch (err) {
      setError(err?.response?.data?.detail || "Login failed. Check credentials.");
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = role === "admin";

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--bg)",
      padding: "1.5rem",
    }}>
      {/* Background glow */}
      <div style={{
        position:"fixed", top:"20%", left:"50%", transform:"translateX(-50%)",
        width:500, height:500, borderRadius:"50%",
        background: isAdmin ? "radial-gradient(circle, rgba(124,92,252,0.12), transparent 70%)" : "radial-gradient(circle, rgba(16,185,129,0.1), transparent 70%)",
        pointerEvents:"none",
      }}/>

      <div className="card fade-in" style={{ width:"100%", maxWidth:420, padding:"2.5rem" }}>
        {/* Header */}
        <div style={{ textAlign:"center", marginBottom:"2rem" }}>
          <div style={{
            width:52, height:52, borderRadius:14,
            background: isAdmin ? "linear-gradient(135deg,#7c5cfc,#f4a261)" : "linear-gradient(135deg,#10b981,#3b82f6)",
            display:"flex", alignItems:"center", justifyContent:"center",
            fontSize:"1.5rem", margin:"0 auto 1rem",
            boxShadow: isAdmin ? "0 8px 24px rgba(124,92,252,0.3)" : "0 8px 24px rgba(16,185,129,0.25)",
          }}>
            {isAdmin ? "📐" : "🎓"}
          </div>
          <h1 style={{ fontSize:"1.5rem", marginBottom:"0.4rem" }}>
            {isAdmin ? "Admin Portal" : "Student Portal"}
          </h1>
          <p style={{ fontSize:"0.82rem" }}>
            {isAdmin ? "Question Generation System" : "Exam Portal · Sign in to continue"}
          </p>
        </div>

        <form onSubmit={handleLogin} style={{ display:"flex", flexDirection:"column", gap:"1rem" }}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-full"
            disabled={loading}
            style={{ marginTop:"0.5rem", background: isAdmin ? undefined : "linear-gradient(135deg,#10b981,#3b82f6)", boxShadow: isAdmin ? undefined : "0 4px 18px rgba(16,185,129,0.25)" }}
          >
            {loading ? <><div className="spinner" />Signing in…</> : `Sign in as ${isAdmin ? "Admin" : "Student"}`}
          </button>
        </form>

        {/* Role switcher */}
        <div style={{ textAlign:"center", marginTop:"1.5rem", fontSize:"0.78rem", color:"var(--text-muted)" }}>
          {isAdmin ? (
            <a href="/student/login" style={{ color:"var(--success)" }}>Student login →</a>
          ) : (
            <a href="/admin/login" style={{ color:"var(--primary-light)" }}>Admin login →</a>
          )}
        </div>
      </div>
    </div>
  );
}
