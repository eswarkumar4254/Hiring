/**
 * components/shared/Sidebar.jsx
 * Role-aware collapsible sidebar navigation.
 */
import { useNavigate, useLocation } from "react-router-dom";

const ADMIN_NAV = [
  { section: "Generation", links: [
    { icon:"⚡", label:"MCQ Generator", path:"/admin/generate" },
    { icon:"✎", label:"Design Exam", path:"/admin/design" },
    { icon:"📤", label:"Bulk Upload", path:"/admin/upload" },
  ]},
  { section: "Management", links: [
    { icon:"📋", label:"Question Bank", path:"/admin/questions" },
    { icon:"🎯", label:"Exams", path:"/admin/exams" },
  ]},
  { section: "Settings", links: [
    { icon:"⚙️", label:"Configuration", path:"/admin/settings" },
  ]},
];

const STUDENT_NAV = [
  { section: "Exams", links: [
    { icon:"🏠", label:"Dashboard", path:"/student/dashboard" },
    { icon:"📝", label:"Take Exam", path:"/student/exam" },
    { icon:"📊", label:"My Results", path:"/student/results" },
  ]},
];

export function Sidebar({ role = "admin", onLogout }) {
  const navigate  = useNavigate();
  const location  = useLocation();
  const navGroups = role === "admin" ? ADMIN_NAV : STUDENT_NAV;

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">📐</div>
        <div className="logo-text">
          <span>QGS Platform</span>
          <span>{role === "admin" ? "Admin Portal" : "Student Portal"}</span>
        </div>
      </div>

      {/* Nav groups */}
      {navGroups.map(group => (
        <div className="sidebar-section" key={group.section}>
          <div className="sidebar-section-label">{group.section}</div>
          <nav className="sidebar-nav">
            {group.links.map(link => (
              <button
                key={link.path}
                className={`sidebar-link${location.pathname === link.path ? " active" : ""}`}
                onClick={() => navigate(link.path)}
              >
                <span className="link-icon">{link.icon}</span>
                {link.label}
              </button>
            ))}
          </nav>
        </div>
      ))}

      {/* Footer */}
      <div className="sidebar-footer">
        <button className="btn btn-secondary btn-full btn-sm" onClick={onLogout}>
          ← Log Out
        </button>
      </div>
    </aside>
  );
}
