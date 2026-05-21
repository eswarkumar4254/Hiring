/**
 * pages/admin/ExamsPage.jsx
 * Exam listing with terminate control.
 */
import { useEffect, useState } from "react";
import { examAPI } from "../../services/api";
import { EmptyState, Toast } from "../../components/shared/ui";

export default function ExamsPage() {
  const [exams,   setExams]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast,   setToast]   = useState({ msg:"", type:"" });

  const showToast = (msg, type="success") => { setToast({ msg, type }); setTimeout(()=>setToast({msg:"",type:""}), 3000); };

  const load = async () => {
    setLoading(true);
    try { const r = await examAPI.listExams(); setExams(r.data || []); }
    catch { showToast("Failed to load exams", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const terminate = async (code) => {
    if (!confirm(`Terminate exam ${code}? This cannot be undone.`)) return;
    try { await examAPI.terminateExam(code); showToast(`Exam ${code} terminated`); load(); }
    catch (e) { showToast(e?.response?.data?.detail || "Failed to terminate", "error"); }
  };

  return (
    <div className="page-wrapper fade-in">
      <Toast {...toast} />

      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1.5rem" }}>
        <div>
          <h2 style={{ marginBottom:"0.2rem" }}>Exams</h2>
          <p style={{ fontSize:"0.82rem" }}>{exams.length} exam{exams.length!==1?"s":""} in the system</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={load}>↺ Refresh</button>
      </div>

      {loading ? (
        <div style={{ textAlign:"center", padding:"3rem", color:"var(--text-muted)" }}>
          <div className="spinner" style={{ margin:"0 auto 1rem" }} /> Loading…
        </div>
      ) : exams.length === 0 ? (
        <div className="card" style={{ padding:0 }}>
          <EmptyState icon="🎯" title="No exams yet" body="Generate your first exam from the MCQ Generator." />
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th><th>Title</th><th>Questions</th><th>Students</th>
                <th>Visibility</th><th>Status</th><th>OTP</th><th></th>
              </tr>
            </thead>
            <tbody>
              {exams.map(e => (
                <tr key={e.exam_code}>
                  <td><code style={{ background:"rgba(124,92,252,0.1)", padding:"0.15rem 0.5rem", borderRadius:4, color:"var(--primary-light)", fontSize:"0.82rem" }}>{e.exam_code}</code></td>
                  <td><strong>{e.title}</strong></td>
                  <td>{e.question_count}</td>
                  <td>{e.assigned_students || "All"}</td>
                  <td>
                    <span className={`badge ${e.is_public ? "badge-success" : "badge-primary"}`}>
                      {e.is_public ? "Public" : "Private"}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${e.is_active ? "badge-success" : "badge-muted"}`}>
                      {e.is_active ? "Active" : "Closed"}
                    </span>
                  </td>
                  <td>
                    <code style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"0.9rem", color:"var(--accent)" }}>
                      {e.verification_code || "—"}
                    </code>
                  </td>
                  <td>
                    {e.is_active && (
                      <button className="btn btn-danger btn-sm" onClick={()=>terminate(e.exam_code)}>
                        Terminate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
