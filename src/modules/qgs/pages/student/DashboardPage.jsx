import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { qgsService } from "../../services/qgsService";
import { EmptyState } from "../../components/QGSUI";

function ScoreBar({ pct }) {
  const color = pct >= 70 ? "#10b981" : pct >= 40 ? "#f59e0b" : "#ef4444";
  return (
    <div style={{ background:"rgba(255,255,255,0.06)", borderRadius:100, height:6, overflow:"hidden", marginTop:"0.3rem" }}>
      <div style={{ width:`${pct}%`, height:"100%", background:color, borderRadius:100, transition:"width 0.5s" }} />
    </div>
  );
}

export default function DashboardPage() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try { 
        const r = await qgsService.listSessions(); 
        // Adapt backend listSessions response to what frontend expects
        // Backend returns List[MCQExamSessionOut]
        setData({ attempted_exams: r.data || [], assigned_exams: [] }); 
        // Note: Assigned exams (unattempted) will need a separate endpoint or logic
      }
      catch (err) {
        console.error("Failed to load QGS dashboard", err);
      }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return (
    <div className="page-wrapper" style={{ textAlign:"center", paddingTop:"4rem", color:"var(--text-muted)" }}>
      <div className="spinner" style={{ margin:"0 auto 1rem" }}/>Loading dashboard…
    </div>
  );

  const assigned = data?.assigned_exams || [];
  const attempted = data?.attempted_exams || [];

  return (
    <div className="page-wrapper fade-in">
      {/* Join Exam Card */}
      <div className="card" style={{ padding:"1.5rem", marginBottom:"2rem" }}>
        <h3 style={{ marginBottom:"0.5rem" }}>Join New Assessment</h3>
        <p style={{ fontSize:"0.85rem", color:"var(--text-muted)", marginBottom:"1rem" }}>Enter your exam code and verification OTP to start.</p>
        <button 
            className="btn btn-primary"
            onClick={() => navigate("/candidate/qgs/exam-join")}
        >
            Enter Exam Code
        </button>
      </div>

      {/* Stats */}
      <div className="grid-3" style={{ marginBottom:"2rem" }}>
        {[
          { label:"Attempted",         value:attempted.length, icon:"✅" },
          { label:"Avg Score",         value: attempted.length
              ? `${Math.round(attempted.reduce((s,a)=>s+(a.score_percent || 0),0)/(attempted.length || 1))}%`
              : "—", icon:"📊" },
        ].map(s=>(
          <div className="stat-card card" key={s.label}>
            <div style={{ fontSize:"1.5rem" }}>{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Attempted exams */}
      {attempted.length > 0 ? (
        <>
          <h3 style={{ marginBottom:"1rem" }}>My Attempts</h3>
          <div className="table-wrap">
            <table className="qgs-table">
              <thead>
                <tr><th>Exam</th><th>Status</th><th>Date</th></tr>
              </thead>
              <tbody>
                {attempted.map(a => (
                  <tr key={a.id}>
                    <td>
                      <div style={{ fontWeight:600 }}>{a.title || "MCQ Exam"}</div>
                      <code style={{ fontSize:"0.72rem", color:"var(--text-muted)" }}>{a.exam_code}</code>
                    </td>
                    <td>
                      <span className={`badge ${a.status==="completed" ? "badge-success" : "badge-warning"}`}>
                        {a.status}
                      </span>
                    </td>
                    <td style={{ fontSize:"0.78rem", color:"var(--text-muted)" }}>
                      {new Date(a.started_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="card" style={{ padding:0 }}>
           <EmptyState icon="📭" title="No attempts yet" body="Join an exam using the code provided by your recruiter." />
        </div>
      )}
    </div>
  );
}
