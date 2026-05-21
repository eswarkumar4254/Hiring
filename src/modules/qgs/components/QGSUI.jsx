import React from 'react';

/**
 * components/shared/Topbar.jsx
 */
export function Topbar({ title, subtitle, actions }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="topbar-title">{title}</div>
        {subtitle && <div className="topbar-sub">{subtitle}</div>}
      </div>
      <div className="topbar-right">
        {actions}
      </div>
    </header>
  );
}

/**
 * components/shared/Toast.jsx
 */
export function Toast({ msg, type = "success" }) {
  if (!msg) return null;
  const bg = { success: "#10b981", error: "#ef4444", info: "#7c5cfc" }[type] || "#10b981";
  return (
    <div style={{
      position: "fixed", bottom: 24, right: 24, zIndex: 9999,
      padding: "0.8rem 1.5rem",
      background: bg,
      color: "#fff",
      borderRadius: 12,
      fontSize: "0.85rem",
      fontWeight: 600,
      boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
      animation: "fadeIn 0.3s ease",
    }}>
      {msg}
    </div>
  );
}

/**
 * components/shared/LoadingOverlay.jsx
 */
export function LoadingOverlay({ msg = "Loading…" }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 9000,
      background: "rgba(10,10,18,0.88)",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      gap: "1.25rem",
    }}>
      <div className="spinner" style={{ width:44, height:44, borderWidth:3 }} />
      <p style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"0.82rem", color:"rgba(255,255,255,0.6)", letterSpacing:"0.06em" }}>
        {msg}
      </p>
    </div>
  );
}

/**
 * components/shared/EmptyState.jsx
 */
export function EmptyState({ icon = "📭", title, body, action }) {
  return (
    <div style={{ textAlign:"center", padding:"3rem 1rem", color:"var(--text-muted)" }}>
      <div style={{ fontSize:"2.5rem", marginBottom:"0.75rem" }}>{icon}</div>
      <h3 style={{ color:"var(--text)", marginBottom:"0.5rem" }}>{title}</h3>
      <p style={{ fontSize:"0.85rem", marginBottom: action ? "1.25rem" : 0 }}>{body}</p>
      {action}
    </div>
  );
}
