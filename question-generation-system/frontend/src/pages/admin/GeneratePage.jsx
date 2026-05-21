/**
 * pages/admin/GeneratePage.jsx
 * AI MCQ generation with diagram auto-repair and one-click publish.
 */
import { useRef, useState } from "react";
import { MermaidDiagram } from "../../components/shared/MermaidDiagram";
import { LoadingOverlay, Toast } from "../../components/shared/ui";
import { generateWithAutoRepair, EXAM_TYPES, SYLLABUS_MAP, CORPORATE_TRACKS, EDUCATION_TRACKS } from "../../utils/groqClient";
import { examAPI } from "../../services/api";

const DIFF_CHIPS = {
  easy: "chip-easy", medium: "chip-medium", hard: "chip-hard", expert: "chip-expert",
};
const LOADING_MSGS = [
  "Briefing the AI professor…", "Crafting clever distractors…",
  "Forging exam questions…", "Validating diagrams…", "Building Mermaid graphs…",
];

function QuestionCard({ q, index }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="card" style={{ marginBottom:"0.9rem", overflow:"hidden" }}>
      {/* Header */}
      <div
        onClick={() => setOpen(v => !v)}
        style={{
          display:"flex", alignItems:"center", gap:"0.7rem",
          padding:"0.75rem 1.1rem",
          background:"rgba(255,255,255,0.03)",
          borderBottom: open ? "1px solid var(--border)" : "none",
          cursor:"pointer",
        }}
      >
        <span style={{
          background:"var(--primary)", color:"#fff",
          borderRadius:7, width:26, height:26,
          display:"flex", alignItems:"center", justifyContent:"center",
          fontWeight:800, fontSize:"0.78rem", flexShrink:0,
        }}>{index+1}</span>

        <span className={`badge ${DIFF_CHIPS[q.difficulty] || "badge-muted"}`}>{q.difficulty}</span>
        <span className="badge badge-muted" style={{ textTransform:"none", letterSpacing:0 }}>{q.type}</span>
        <span style={{ marginLeft:"auto", fontSize:"0.7rem", color:"var(--text-muted)" }}>
          {q.marks}mk · {open?"▲":"▼"}
        </span>
      </div>

      {open && (
        <div style={{ padding:"1rem 1.1rem" }}>
          <p style={{ fontWeight:500, lineHeight:1.65, color:"var(--text)", marginBottom:"0.8rem" }}>{q.question}</p>
          {q.diagram && <MermaidDiagram code={q.diagram} id={`q${index}`} />}

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0.5rem", marginBottom:"0.8rem" }}>
            {["A","B","C","D"].map(k => {
              const correct = k === q.correct_answer;
              return (
                <div key={k} style={{
                  display:"flex", gap:"0.5rem", alignItems:"flex-start",
                  padding:"0.6rem 0.8rem", borderRadius:8,
                  border: correct ? "1.5px solid var(--success)" : "1px solid var(--border)",
                  background: correct ? "rgba(16,185,129,0.08)" : "transparent",
                  color: correct ? "var(--success)" : "var(--text-muted)",
                  fontSize:"0.82rem",
                }}>
                  <strong style={{ flexShrink:0 }}>{k}.</strong>
                  <span>{q.options[k]}</span>
                </div>
              );
            })}
          </div>

          {q.explanation && (
            <div style={{
              padding:"0.75rem 1rem",
              background:"rgba(244,162,97,0.06)",
              border:"1px solid rgba(244,162,97,0.15)",
              borderRadius:8,
            }}>
              <div style={{ fontSize:"0.62rem", textTransform:"uppercase", letterSpacing:"0.1em", color:"var(--accent)", marginBottom:"0.3rem" }}>Explanation</div>
              <p style={{ fontSize:"0.8rem", lineHeight:1.6, color:"var(--text-muted)", margin:0 }}>{q.explanation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function GeneratePage() {
  const [categoryMode, setCategoryMode] = useState("corporate");
  const [topics,      setTopics]      = useState(SYLLABUS_MAP[Object.keys(CORPORATE_TRACKS)[0]] || "");
  const [qty,         setQty]         = useState(8);
  const [difficulty,  setDifficulty]  = useState("medium");
  const [examType,    setExamType]    = useState(Object.keys(CORPORATE_TRACKS)[0]);
  const [customTitle, setCustomTitle] = useState("");

  const [generating, setGenerating] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [exam,       setExam]       = useState(null);
  const [error,      setError]      = useState("");
  const [toast,      setToast]      = useState({ msg:"", type:"" });

  // Publish state
  const [publishing,   setPublishing]   = useState(false);
  const [audience,     setAudience]     = useState("public");
  const [examCode,     setExamCode]     = useState("");
  const [emailList,    setEmailList]    = useState("");
  const [publishResult,setPublishResult]= useState(null);

  const timerRef = useRef(null);

  const showToast = (msg, type="success") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg:"", type:"" }), 3500);
  };

  const handleCategoryChange = (mode) => {
    setCategoryMode(mode);
    const tracks = mode === "corporate" ? Object.keys(CORPORATE_TRACKS) : Object.keys(EDUCATION_TRACKS);
    setExamType(tracks[0]);
    setTopics(SYLLABUS_MAP[tracks[0]] || "");
  };

  const autoFill = () => {
    setTopics(SYLLABUS_MAP[examType] || "");
    showToast(`✓ Official ${examType} syllabus loaded`);
  };

  const generate = async () => {
    if (!topics.trim()) { setError("Enter at least one topic."); return; }
    setError(""); setExam(null); setPublishResult(null); setGenerating(true);
    let mi = 0;
    setLoadingMsg(LOADING_MSGS[0]);
    timerRef.current = setInterval(() => { mi=(mi+1)%LOADING_MSGS.length; setLoadingMsg(LOADING_MSGS[mi]); }, 1800);

    try {
      const result = await generateWithAutoRepair({ topics, qty, difficulty, examType, customTitle });
      setExam(result);
      showToast(`✓ ${result.questions.length} questions generated!`);
    } catch (err) {
      setError(err.message || "Generation failed.");
    } finally {
      clearInterval(timerRef.current);
      setGenerating(false);
      setLoadingMsg("");
    }
  };

  const publish = async () => {
    if (!exam) return;
    const emails = audience === "private"
      ? emailList.split(/[\n,]/).map(e=>e.trim().toLowerCase()).filter(Boolean)
      : [];
    if (audience === "private" && !emails.length) { setError("Add student emails for a private exam."); return; }
    setError(""); setPublishing(true);

    try {
      const qs = exam.questions.map(q => ({
        prompt: q.question + (q.diagram ? `\n[[DIAGRAM_MERMAID]]${q.diagram}\n[[DIAGRAM_ALT]]Diagram` : ""),
        option_a: q.options.A, option_b: q.options.B, option_c: q.options.C, option_d: q.options.D,
        correct_option: q.correct_answer, topic: (topics || "general").toLowerCase(),
      }));
      const uploadRes = await examAPI.bulkUpload(qs);
      const ids = uploadRes.data?.question_ids || [];

      let code = examCode.trim().toUpperCase().replace(/[^A-Z0-9]+/g,"-");
      if (!code) {
        const base = (exam.exam_title||topics).toUpperCase().replace(/[^A-Z0-9]+/g,"-").slice(0,10);
        code = `${base}-${String(Math.floor(100+Math.random()*900))}`;
      }
      const res = await examAPI.createExam({
        code, title: exam.exam_title || customTitle || `${topics} Exam`,
        question_ids: ids, student_emails: emails,
      });
      setPublishResult(res.data);
      showToast(`🎉 Exam ${res.data.exam_code} created!`);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Publish failed.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <>
      {generating && <LoadingOverlay msg={loadingMsg} />}
      <Toast {...toast} />

      <div className="page-wrapper fade-in">
        {/* Config card */}
        <div className="card" style={{ padding:"1.75rem", marginBottom:"1.5rem" }}>
          <div style={{ marginBottom:"1.5rem" }}>
            <div className="badge badge-primary" style={{ marginBottom:"0.6rem" }}>AI Generation Track</div>
            <h2 style={{ marginBottom:"0.3rem" }}>Generate MCQ Questions</h2>
            <p style={{ fontSize:"0.82rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>Powered by Groq + Llama 3.3 · Select your target assessment domain</p>

            {/* Category Mode Selector */}
            <div style={{ display: "flex", gap: "0.5rem", background: "rgba(0,0,0,0.2)", padding: "0.35rem", borderRadius: 10, maxWidth: 450 }}>
              <button
                type="button"
                onClick={() => handleCategoryChange("corporate")}
                style={{
                  flex: 1, padding: "0.6rem 1rem", borderRadius: 8, cursor: "pointer", border: "none",
                  fontWeight: categoryMode === "corporate" ? 700 : 500,
                  fontSize: "0.85rem",
                  background: categoryMode === "corporate" ? "var(--primary)" : "transparent",
                  color: categoryMode === "corporate" ? "#fff" : "var(--text-muted)",
                  transition: "all 0.2s"
                }}
              >
                🏢 Corporate & Competitive
              </button>
              <button
                type="button"
                onClick={() => handleCategoryChange("education")}
                style={{
                  flex: 1, padding: "0.6rem 1rem", borderRadius: 8, cursor: "pointer", border: "none",
                  fontWeight: categoryMode === "education" ? 700 : 500,
                  fontSize: "0.85rem",
                  background: categoryMode === "education" ? "var(--primary)" : "transparent",
                  color: categoryMode === "education" ? "#fff" : "var(--text-muted)",
                  transition: "all 0.2s"
                }}
              >
                🎓 Educational Institutions
              </button>
            </div>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"1rem" }}>
            {/* Exam type */}
            <div className="form-group" style={{ gridColumn:"1/-1" }}>
              <label>Target Track / Subject</label>
              <select value={examType} onChange={e=>{ setExamType(e.target.value); setTopics(SYLLABUS_MAP[e.target.value] || ""); }}>
                {(categoryMode === "corporate" ? Object.keys(CORPORATE_TRACKS) : Object.keys(EDUCATION_TRACKS)).map(t=><option key={t}>{t}</option>)}
              </select>
            </div>

            {/* Topics */}
            <div className="form-group" style={{ gridColumn:"1/-1" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <label>Topics <span style={{ color:"var(--text-dim)", fontWeight:400, textTransform:"none", letterSpacing:0 }}>(comma-separated)</span></label>
                <button className="btn btn-ghost btn-sm" onClick={autoFill}>💡 Official Syllabus</button>
              </div>
              <input value={topics} onChange={e=>setTopics(e.target.value)} placeholder={`e.g. ${SYLLABUS_MAP[examType]?.split(",")[0]}…`} />
            </div>

            {/* Difficulty */}
            <div className="form-group">
              <label>Difficulty</label>
              <div style={{ display:"flex", gap:"0.5rem", flexWrap:"wrap", marginTop:"0.25rem" }}>
                {["easy","medium","hard","expert"].map(d => (
                  <button key={d} className={`badge ${difficulty===d ? DIFF_CHIPS[d] : "badge-muted"}`}
                    style={{ cursor:"pointer", border: difficulty===d ? undefined : "1px solid var(--border)", padding:"0.35rem 0.85rem", fontSize:"0.72rem" }}
                    onClick={() => setDifficulty(d)}>
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Count */}
            <div className="form-group">
              <label>Number of Questions</label>
              <div style={{ display:"flex", alignItems:"center", gap:"0.5rem" }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setQty(v=>Math.max(1,v-1))}>−</button>
                <span style={{ minWidth:32, textAlign:"center", fontWeight:800, fontSize:"1.1rem" }}>{qty}</span>
                <button className="btn btn-secondary btn-sm" onClick={() => setQty(v=>Math.min(20,v+1))}>+</button>
              </div>
            </div>

            {/* Custom title */}
            <div className="form-group" style={{ gridColumn:"1/-1" }}>
              <label>Custom Exam Title <span style={{ color:"var(--text-dim)", fontWeight:400, textTransform:"none", letterSpacing:0 }}>(optional)</span></label>
              <input value={customTitle} onChange={e=>setCustomTitle(e.target.value)} placeholder="e.g. OS Fundamentals – Midterm 2026" />
            </div>
          </div>

          <button className="btn btn-primary btn-full btn-lg" style={{ marginTop:"1.25rem" }} onClick={generate} disabled={generating}>
            ⚡ Generate Questions
          </button>
          {error && <div className="alert alert-error" style={{ marginTop:"0.75rem" }}>{error}</div>}
        </div>

        {/* Results */}
        {exam && (
          <>
            {/* Stats */}
            <div className="grid-4" style={{ marginBottom:"1.25rem" }}>
              {[
                ["Questions",   exam.questions.length],
                ["Total Marks", exam.questions.reduce((s,q)=>s+(q.marks||1),0)],
                ["Diagrams",    exam.questions.filter(q=>q.type!=="mcq").length],
                ["Difficulty",  difficulty],
              ].map(([l,v])=>(
                <div className="stat-card" key={l}>
                  <div className="stat-label">{l}</div>
                  <div className="stat-value" style={{ fontSize:"1.4rem" }}>{v}</div>
                </div>
              ))}
            </div>

            <h3 style={{ marginBottom:"1rem" }}>{exam.exam_title}</h3>
            {exam.questions.map((q,i) => <QuestionCard key={i} q={q} index={i} />)}

            {/* Publish */}
            <div className="card" style={{ padding:"1.75rem", marginTop:"1.5rem" }}>
              <h3 style={{ marginBottom:"0.4rem" }}>Create Exam + Generate OTP</h3>
              <p style={{ fontSize:"0.82rem", marginBottom:"1.25rem" }}>Upload questions to the bank and create a live exam.</p>

              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"1rem", marginBottom:"1rem" }}>
                <div className="form-group">
                  <label>Exam Code <span style={{ color:"var(--text-dim)", fontWeight:400, textTransform:"none", letterSpacing:0 }}>(auto if blank)</span></label>
                  <input value={examCode} onChange={e=>setExamCode(e.target.value)} placeholder="e.g. OS-MID-2026" />
                </div>
                <div className="form-group">
                  <label>Audience</label>
                  <select value={audience} onChange={e=>setAudience(e.target.value)}>
                    <option value="public">Public — all students</option>
                    <option value="private">Private — specific students</option>
                  </select>
                </div>
              </div>

              {audience==="private" && (
                <div className="form-group" style={{ marginBottom:"1rem" }}>
                  <label>Student Emails (comma or newline)</label>
                  <textarea rows={3} value={emailList} onChange={e=>setEmailList(e.target.value)} placeholder="alice@uni.edu, bob@uni.edu" />
                </div>
              )}

              <button className="btn btn-primary" onClick={publish} disabled={publishing}>
                {publishing ? <><div className="spinner" />Creating…</> : "Create Exam + Generate OTP"}
              </button>

              {error && <div className="alert alert-error" style={{ marginTop:"0.75rem" }}>{error}</div>}

              {publishResult && (
                <div style={{ marginTop:"1.25rem", padding:"1.25rem", background:"rgba(16,185,129,0.07)", border:"1px solid rgba(16,185,129,0.2)", borderRadius:12 }}>
                  <div style={{ fontSize:"0.7rem", textTransform:"uppercase", letterSpacing:"0.1em", color:"var(--success)", marginBottom:"0.6rem" }}>✓ Exam Created</div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0.6rem", marginBottom:"1rem", fontSize:"0.85rem" }}>
                    {[
                      ["Exam Code",  publishResult.exam_code],
                      ["Title",      publishResult.title || exam.exam_title],
                      ["Questions",  publishResult.question_count],
                      ["Visibility", publishResult.is_public ? "Public" : "Private"],
                    ].map(([l,v])=>(
                      <div key={l}><span style={{ color:"var(--text-muted)" }}>{l}: </span><strong>{v}</strong></div>
                    ))}
                  </div>
                  <div style={{ marginBottom:"0.4rem", fontSize:"0.72rem", color:"var(--text-muted)", textTransform:"uppercase", letterSpacing:"0.1em" }}>Verification OTP</div>
                  <div className="otp-display">{publishResult.verification_code}</div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
