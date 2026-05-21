import React, { useEffect, useRef } from "react";

/**
 * components/shared/MermaidDiagram.jsx
 * Reusable Mermaid diagram renderer — dark theme aware.
 */
export function MermaidDiagram({ code, id }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || !code) return;
    let cancelled = false;

    (async () => {
      try {
        const m = await import("https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs");
        m.default.initialize({ startOnLoad: false, theme: "dark", darkMode: true });
        const uid = `merm-${id || Math.random().toString(36).slice(2,9)}`;
        const { svg } = await m.default.render(uid, code);
        if (!cancelled && ref.current) ref.current.innerHTML = svg;
      } catch {
        if (!cancelled && ref.current)
          ref.current.innerHTML = `<div style="font-size:0.78rem;color:var(--text-muted);padding:0.75rem;border:1px dashed var(--border);border-radius:8px;">Diagram preview unavailable.</div>`;
      }
    })();

    return () => { cancelled = true; };
  }, [code, id]);

  return (
    <div
      ref={ref}
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid var(--border)",
        borderRadius: 10,
        padding: "1rem",
        marginBottom: "0.75rem",
        display: "flex",
        justifyContent: "center",
        minHeight: 60,
      }}
    />
  );
}
