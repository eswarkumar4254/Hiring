/**
 * pages/student/ExamPage.jsx
 * Lightweight exam-taking interface for the QGS standalone frontend.
 * (No proctoring — proctoring lives in the main student-portal.)
 */
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { studentExamAPI } from "../../services/api";
import { MermaidDiagram } from "../../components/shared/MermaidDiagram";
import { Toast } from "../../components/shared/ui";

const MARKERS = { img: "[[IMAGE_URL]]", diagram: "[[DIAGRAM_MERMAID]]" };

function parsePrompt(raw) {
  let text = String(raw || "");
  let diagram = "";
  text = text.replace(/\[\[DIAGRAM_MERMAID\]\]([\s\S]*?)(?=\[\[|$)/g, (_,v)=>{ diagram=v.trim(); return ""; });
  text = text.replace(/\[\[[\w_]+\]\][^\[[\]]]*/g, "");
  return { text: text.trim(), diagram };
}

function OptionButton({ label, text, selected, correct, revealed, onClick }) {
  let bg = "rgba(255,255,255,0.03)";
  let border = "var(--border)";
  let color = "var(--text-muted)";

  if (selected && !revealed) { bg="rgba(124,92,252,0.12)"; border="var(--primary)"; color="var(--primary-light)"; }
  if (revealed && label===correct) { bg="rgba(16,185,129,0.1)"; border="var(--success)"; color="var(--success)"; }
  if (revealed && selected && label!==correct) { bg="rgba(239,68,68,0.1)"; border="var(--danger)"; color="var(--danger)"; }

  return (
    <button
      onClick={onClick}
      disabled={revealed}
      style={{
        display:"flex", gap:"0.6rem", alignItems:"flex-start",
        padding:"0.75rem 1rem", borderRadius:10,
        border:`1.5px solid ${border}`, background:bg, color,
        fontSize:"0.875rem", cursor:revealed?"default":"pointer",
        textAlign:"left", lineHeight:1.5, transition:"all 0.15s",
        width:"100%",
      }}
    >
      <strong style={{ flexShrink:0, minWidth:16 }}>{label}.</strong>
      <span>{text}</span>
    </button>
  );
}

export default function ExamPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [step,      setStep]      = useState("select"); // select | verify | taking | done
  const [examCode,  setExamCode]  = useState(location.state?.examCode || "");
  const [otp,       setOtp]       = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [idx,       setIdx]       = useState(0);
  const [answers,   setAnswers]   = useState({});
  const [result,    setResult]    = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");
  const [toast,     setToast]     = useState({ msg:"", type:"" });
  const [timeLeft,  setTimeLeft]  = useState(20*60);
  const [revealed,  setRevealed]  = useState({});

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast({msg:"",type:""}),3000); };

  // ── Timer ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (step !== "taking") return;
    const t = setInterval(() => setTimeLeft(v => { if (v<=1) { clearInterval(t); submitExam(); return 0; } return v-1; }), 1000);
    return () => clearInterval(t);
  }, [step]);

  const fmtTime = s => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

  // ── Start ──────────────────────────────────────────────────────────────
  const startExam = async () => {
    if (!examCode.trim()||!otp.trim()) { setError("Enter exam code and OTP."); return; }
    setError(""); setLoading(true);
    try {
      const sessRes = await studentExamAPI.start({ exam_code:examCode.trim().toUpperCase(), verification_code:otp.trim() });
      const sid = sessRes.data.session_id;
      setSessionId(sid);
      const qRes = await studentExamAPI.questions(examCode.trim().toUpperCase());
      setQuestions(qRes.data || []);
      setStep("taking");
      setIdx(0);
    } catch (e) {
      setError(e?.response?.data?.detail || "Could not start exam.");
    } finally { setLoading(false); }
  };

  // ── Answer ─────────────────────────────────────────────────────────────
  const selectAnswer = async (qid, option) => {
    if (revealed[qid]) return;
    setAnswers(prev => ({ ...prev, [qid]: option }));
    try { await studentExamAPI.saveAnswer({ session_id:sessionId, question_id:qid, selected_option:option }); }
    catch { /* sync failure — non-fatal */ }
  };

  // ── Submit ─────────────────────────────────────────────────────────────
  const submitExam = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    try {
      const r = await studentExamAPI.submit(sessionId);
      setResult(r.data);
      setStep("done");
    } catch (e) {
      showToast(e?.response?.data?.detail || "Submit failed", "error");
    } finally { setLoading(false); }
  }, [sessionId]);

  // ── Current question ───────────────────────────────────────────────────
  const current = questions[idx];
  const parsed  = current ? parsePrompt(current.prompt) : null;

  // ═══════════════════════════════════════════════════════════
  if (step === "select") return (
    <div className="page-wrapper fade-in" style={{ maxWidth:520, margin:"0 auto" }}>
      <Toast {...toast} />
      <div className="card" style={{ padding:"2rem" }}>
        <h2 style={{ marginBottom:"0.3rem" }}>Join Exam</h2>
        <p style={{ fontSize:"0.82rem", marginBottom:"1.5rem" }}>Enter your exam code and verification OTP to start.</p>

        <div style={{ display:"flex", flexDirection:"column", gap:"1rem" }}>
          <div className="form-group">
            <label>Exam Code</label>
            <input value={examCode} onChange={e=>setExamCode(e.target.value)} placeholder="e.g. OS-MID-2026" />
          </div>
          <div className="form-group">
            <label>Verification OTP</label>
            <input value={otp} onChange={e=>setOtp(e.target.value)} placeholder="6-digit OTP" maxLength={8} />
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <button className="btn btn-primary btn-full btn-lg" onClick={startExam} disabled={loading}>
            {loading ? <><div className="spinner"/>Starting…</> : "Start Exam →"}
          </button>
        </div>
      </div>
    </div>
  );

  if (step === "done") return (
    <div className="page-wrapper fade-in" style={{ maxWidth:520, margin:"0 auto", textAlign:"center" }}>
      <div className="card" style={{ padding:"2.5rem" }}>
        <div style={{ fontSize:"3rem", marginBottom:"0.75rem" }}>
          {result?.score_percent >= 70 ? "🎉" : result?.score_percent >= 40 ? "✅" : "📝"}
        </div>
        <h2 style={{ marginBottom:"0.5rem" }}>Exam Submitted</h2>
        <div style={{ fontSize:"3.5rem", fontWeight:900, letterSpacing:"-0.04em",
          color: result?.score_percent>=70?"var(--success)":result?.score_percent>=40?"var(--warning)":"var(--danger)",
          margin:"1rem 0"
        }}>
          {result?.score_percent?.toFixed(1)}%
        </div>
        <p style={{ marginBottom:"0.5rem" }}>
          {result?.correct_answers}/{result?.total_questions} correct answers
        </p>
        <button className="btn btn-secondary" style={{ marginTop:"1.5rem" }} onClick={()=>navigate("/student/dashboard")}>
          ← Back to Dashboard
        </button>
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════
  // Exam taking view
  const answered = Object.keys(answers).length;
  const progress = questions.length ? (answered/questions.length)*100 : 0;

  return (
    <div className="page-wrapper fade-in" style={{ maxWidth:760 }}>
      <Toast {...toast} />

      {/* Header bar */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1.25rem" }}>
        <div>
          <div style={{ fontSize:"0.72rem", color:"var(--text-muted)", textTransform:"uppercase", letterSpacing:"0.1em" }}>Question</div>
          <div style={{ fontWeight:800, fontSize:"1.25rem" }}>{idx+1} <span style={{ fontWeight:400, color:"var(--text-muted)" }}>/ {questions.length}</span></div>
        </div>
        <div style={{
          fontFamily:"'JetBrains Mono',monospace", fontWeight:700,
          color: timeLeft < 120 ? "var(--danger)" : "var(--text)",
          fontSize:"1.2rem",
        }}>
          ⏱ {fmtTime(timeLeft)}
        </div>
        <button className="btn btn-danger btn-sm" onClick={submitExam} disabled={loading}>Submit Exam</button>
      </div>

      {/* Progress bar */}
      <div style={{ background:"rgba(255,255,255,0.06)", borderRadius:100, height:4, marginBottom:"1.5rem", overflow:"hidden" }}>
        <div style={{ width:`${progress}%`, height:"100%", background:"var(--primary)", transition:"width 0.3s" }}/>
      </div>

      {/* Question card */}
      {current && parsed && (
        <div className="card" style={{ padding:"1.5rem", marginBottom:"1rem" }}>
          <p style={{ fontWeight:600, fontSize:"1rem", lineHeight:1.7, color:"var(--text)", marginBottom:"1rem" }}>
            {parsed.text}
          </p>
          {parsed.diagram && <MermaidDiagram code={parsed.diagram} id={`qs-${idx}`} />}

          <div style={{ display:"flex", flexDirection:"column", gap:"0.5rem" }}>
            {current.options.map((opt, oi) => {
              const label = ["A","B","C","D"][oi];
              return (
                <OptionButton
                  key={label}
                  label={label}
                  text={opt}
                  selected={answers[current.id] === label}
                  correct={null}
                  revealed={false}
                  onClick={() => selectAnswer(current.id, label)}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Navigation */}
      <div style={{ display:"flex", justifyContent:"space-between", gap:"0.75rem", marginTop:"0.5rem" }}>
        <button className="btn btn-secondary" onClick={() => setIdx(v=>Math.max(0,v-1))} disabled={idx===0}>
          ← Previous
        </button>

        <div style={{ display:"flex", gap:"0.4rem", flexWrap:"wrap", justifyContent:"center" }}>
          {questions.map((_,i) => (
            <button key={i}
              onClick={()=>setIdx(i)}
              style={{
                width:30, height:30, borderRadius:6, border:"none", cursor:"pointer", fontSize:"0.72rem", fontWeight:700,
                background: i===idx ? "var(--primary)" : answers[questions[i]?.id] ? "rgba(16,185,129,0.2)" : "rgba(255,255,255,0.06)",
                color: i===idx ? "#fff" : answers[questions[i]?.id] ? "var(--success)" : "var(--text-muted)",
              }}
            >{i+1}</button>
          ))}
        </div>

        <button className="btn btn-primary" onClick={() => {
          if (idx < questions.length-1) setIdx(v=>v+1);
          else submitExam();
        }}>
          {idx < questions.length-1 ? "Next →" : "Submit"}
        </button>
      </div>
    </div>
  );
}
