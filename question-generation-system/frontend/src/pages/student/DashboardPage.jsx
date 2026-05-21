/**
 * pages/student/DashboardPage.jsx
 * Student dashboard showing assigned and attempted exams.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { studentExamAPI } from "../../services/api";
import { EmptyState } from "../../components/shared/ui";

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
      try { const r = await studentExamAPI.dashboard(); setData(r.data); }
      catch { /* handled by 401 interceptor */ }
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
      {/* Stats */}
      <div className="grid-3" style={{ marginBottom:"2rem" }}>
        {[
          { label:"Available Exams",  value:assigned.length,  icon:"📋" },
          { label:"Attempted",         value:attempted.length, icon:"✅" },
          { label:"Avg Score",         value: attempted.length
              ? `${Math.round(attempted.reduce((s,a)=>s+a.score_percent,0)/attempted.length)}%`
              : "—", icon:"📊" },
        ].map(s=>(
          <div className="stat-card card" key={s.label}>
            <div style={{ fontSize:"1.5rem" }}>{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Available exams */}
      <h3 style={{ marginBottom:"1rem" }}>Available Exams</h3>
      {assigned.length === 0 ? (
        <div className="card" style={{ padding:0, marginBottom:"2rem" }}>
          <EmptyState icon="📭" title="No exams available" body="Check back later or contact your admin." />
        </div>
      ) : (
        <div className="grid-2" style={{ marginBottom:"2rem" }}>
          {assigned.map(e => (
            <div key={e.exam_code} className="card glow" style={{ padding:"1.25rem" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"0.75rem" }}>
                <div>
                  <div style={{ fontWeight:700, marginBottom:"0.2rem" }}>{e.title}</div>
                  <code style={{ fontSize:"0.75rem", color:"var(--primary-light)" }}>{e.exam_code}</code>
                </div>
                <span className={`badge ${e.is_public ? "badge-success" : "badge-primary"}`}>
                  {e.is_public ? "Public" : "Private"}
                </span>
              </div>
              <div style={{ fontSize:"0.8rem", color:"var(--text-muted)", marginBottom:"1rem" }}>
                {e.question_count} questions
                {e.has_attempt && <span style={{ color:"var(--warning)", marginLeft:"0.5rem" }}>· Attempted</span>}
              </div>
              <button
                className="btn btn-primary btn-sm btn-full"
                onClick={() => navigate("/student/exam", { state:{ examCode: e.exam_code } })}
              >
                {e.has_attempt ? "Re-attempt Exam" : "Start Exam →"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Attempted exams */}
      {attempted.length > 0 && (
        <>
          <h3 style={{ marginBottom:"1rem" }}>My Attempts</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Exam</th><th>Status</th><th>Score</th><th>Correct</th><th>Date</th></tr>
              </thead>
              <tbody>
                {attempted.map(a => (
                  <tr key={a.session_id}>
                    <td>
                      <div style={{ fontWeight:600 }}>{a.title}</div>
                      <code style={{ fontSize:"0.72rem", color:"var(--text-muted)" }}>{a.exam_code}</code>
                    </td>
                    <td>
                      <span className={`badge ${a.status==="submitted"||a.status==="completed" ? "badge-success" : "badge-warning"}`}>
                        {a.status}
                      </span>
                    </td>
                    <td style={{ minWidth:120 }}>
                      <div style={{ fontWeight:700, color: a.score_percent>=70?"var(--success)":a.score_percent>=40?"var(--warning)":"var(--danger)" }}>
                        {a.score_percent.toFixed(1)}%
                      </div>
                      <ScoreBar pct={a.score_percent} />
                    </td>
                    <td style={{ color:"var(--text-muted)" }}>{a.correct_answers}/{a.total_questions}</td>
                    <td style={{ fontSize:"0.78rem", color:"var(--text-muted)" }}>
                      {new Date(a.started_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
