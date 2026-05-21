import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { qgsService } from "../../services/qgsService";
import { MermaidDiagram } from "../../components/MermaidDiagram";
import { Toast, LoadingOverlay } from "../../components/QGSUI";

function parsePrompt(raw) {
  let text = String(raw || "");
  let diagram = "";
  // Extract diagram if markers present
  text = text.replace(/\[\[DIAGRAM_MERMAID\]\]([\s\S]*?)(?=\[\[|$)/g, (_,v)=>{ diagram=v.trim(); return ""; });
  // Strip other markers
  text = text.replace(/\[\[[\w_]+\]\][^[\]]]*/g, "");
  return { text: text.trim(), diagram };
}

function OptionButton({ label, text, selected, onClick }) {
  let bg = "rgba(255,255,255,0.03)";
  let border = "var(--border)";
  let color = "var(--text-muted)";

  if (selected) { 
    bg="rgba(124,92,252,0.12)"; 
    border="var(--primary)"; 
    color="var(--primary-light)"; 
  }

  return (
    <button
      onClick={onClick}
      style={{
        display:"flex", gap:"0.6rem", alignItems:"flex-start",
        padding:"0.75rem 1rem", borderRadius:10,
        border:`1.5px solid ${border}`, background:bg, color,
        fontSize:"0.875rem", cursor:"pointer",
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
  const [step,      setStep]      = useState("taking"); // taking | done
  const [sessionId, setSessionId] = useState(location.state?.session_id);
  const [questions, setQuestions] = useState(location.state?.questions || []);
  const [examTitle, setExamTitle] = useState(location.state?.exam_title || "Assessment");
  const [idx,       setIdx]       = useState(0);
  const [answers,   setAnswers]   = useState({});
  const [result,    setResult]    = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [toast,     setToast]     = useState({ msg:"", type:"" });
  const [timeLeft,  setTimeLeft]  = useState(30*60); // 30 mins default

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast({msg:"",type:""}),3000); };

  useEffect(() => {
    if (!sessionId || !questions.length) {
        navigate("/candidate/qgs/dashboard");
    }
  }, [sessionId, questions, navigate]);

  // ── Timer ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (step !== "taking") return;
    const t = setInterval(() => setTimeLeft(v => { 
        if (v <= 1) { 
            clearInterval(t); 
            handleSubmit(); 
            return 0; 
        } 
        return v - 1; 
    }), 1000);
    return () => clearInterval(t);
  }, [step]);

  // ── Real-time Termination Check ────────────────────────────────────────
  useEffect(() => {
    if (step !== "taking") return;
    const check = setInterval(async () => {
      try {
        const r = await qgsService.listSessions();
        const currentSession = r.data?.find(s => s.id === sessionId);
        // If session is marked completed in DB (likely due to admin termination)
        if (currentSession && currentSession.status === 'completed') {
          clearInterval(check);
          alert("This assessment has been terminated by the administrator.");
          navigate("/candidate/qgs/dashboard");
        }
      } catch (err) {
        console.error("Health check failed", err);
      }
    }, 10000); // Check every 10s
    return () => clearInterval(check);
  }, [step, sessionId, navigate]);

  const fmtTime = s => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

  const handleSubmit = async () => {
    if (!sessionId) return;
    setLoading(true);
    try {
      const payload = Object.entries(answers).map(([qid, opt]) => ({
        question_id: parseInt(qid),
        selected_option: opt
      }));
      const r = await qgsService.submitExam(sessionId, payload);
      setResult(r.data);
      setStep("done");
    } catch (e) {
      showToast(e?.response?.data?.detail || "Submission failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const current = questions[idx];
  const parsed  = current ? parsePrompt(current.prompt) : null;
  const answeredCount = Object.keys(answers).length;
  const progress = questions.length ? (answeredCount / questions.length) * 100 : 0;

  if (step === "done") return (
    <div className="page-wrapper fade-in" style={{ maxWidth:520, margin:"0 auto", textAlign:"center", paddingTop: "4rem" }}>
      <div className="card" style={{ padding:"2.5rem" }}>
        <div style={{ fontSize:"3rem", marginBottom:"0.75rem" }}>
          {result?.percentage >= 70 ? "🎉" : result?.percentage >= 40 ? "✅" : "📝"}
        </div>
        <h2 style={{ marginBottom:"0.5rem" }}>Exam Submitted</h2>
        <div style={{ 
          fontSize:"3.5rem", fontWeight:900, letterSpacing:"-0.04em",
          color: result?.percentage >= 70 ? "var(--success)" : result?.percentage >= 40 ? "var(--warning)" : "var(--danger)",
          margin:"1rem 0"
        }}>
          {result?.percentage?.toFixed(1)}%
        </div>
        <p style={{ marginBottom:"0.5rem" }}>
          {result?.score}/{result?.total} correct answers
        </p>
        <button className="btn btn-secondary" style={{ marginTop:"1.5rem" }} onClick={()=>navigate("/candidate/qgs/dashboard")}>
          ← Back to Dashboard
        </button>
      </div>
    </div>
  );

  return (
    <div className="page-wrapper fade-in" style={{ maxWidth: 760, margin: "0 auto", paddingTop: "2rem" }}>
      {loading && <LoadingOverlay msg="Submitting assessment..." />}
      <Toast {...toast} />

      {/* Header bar */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1.25rem" }}>
        <div>
          <div style={{ fontSize:"0.72rem", color:"var(--text-muted)", textTransform:"uppercase", letterSpacing:"0.1em" }}>{examTitle}</div>
          <div style={{ fontWeight:800, fontSize:"1.25rem" }}>{idx+1} <span style={{ fontWeight:400, color:"var(--text-muted)" }}>/ {questions.length}</span></div>
        </div>
        <div style={{
          fontFamily:"'JetBrains Mono',monospace", fontWeight:700,
          color: timeLeft < 120 ? "#ef4444" : "var(--text)",
          fontSize:"1.2rem",
        }}>
          ⏱ {fmtTime(timeLeft)}
        </div>
        <button className="btn btn-danger btn-sm" onClick={handleSubmit} disabled={loading}>Submit Exam</button>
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
            {["A","B","C","D"].map(label => {
              const optText = current[`option_${label.toLowerCase()}`];
              return (
                <OptionButton
                  key={label}
                  label={label}
                  text={optText}
                  selected={answers[current.id] === label}
                  onClick={() => setAnswers(prev => ({ ...prev, [current.id]: label }))}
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
          else handleSubmit();
        }}>
          {idx < questions.length-1 ? "Next →" : "Submit"}
        </button>
      </div>
    </div>
  );
}
