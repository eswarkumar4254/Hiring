/**
 * pages/admin/QuestionsPage.jsx
 * Advanced Question Bank Viewer + PDF/CSV Upload + Grouped Exam Creation.
 */
import { useEffect, useRef, useState } from "react";
import { examAPI } from "../../services/api";
import { EmptyState, Toast } from "../../components/shared/ui";

export default function QuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [toast,     setToast]     = useState({ msg:"", type:"" });
  const [uploading, setUploading] = useState(false);
  const [activeGroup, setActiveGroup] = useState("all");

  // Exam creation state
  const [creatingExam, setCreatingExam] = useState(false);
  const [examCode,     setExamCode]     = useState("");
  const [examTitle,    setExamTitle]    = useState("");
  const [audience,     setAudience]     = useState("public");
  const [emailList,    setEmailList]    = useState("");
  const [examResult,   setExamResult]   = useState(null);
  const [examError,    setExamError]    = useState("");

  const csvRef = useRef(null);
  const pdfRef = useRef(null);

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast({msg:"",type:""}),3500); };

  const load = async () => {
    setLoading(true);
    try {
      const r = await examAPI.listQuestions();
      setQuestions(r.data || []);
    } catch {
      showToast("Failed to load questions", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCSV = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const r = await examAPI.uploadCSV(file);
      showToast(`✓ ${r.data.created_count} questions imported from CSV`);
      setActiveGroup(file.filename || "all");
      await load();
    } catch (err) {
      showToast(err?.response?.data?.detail || "CSV upload failed", "error");
    } finally {
      setUploading(false); e.target.value="";
    }
  };

  const handlePDF = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const r = await examAPI.uploadPDF(file);
      showToast(`✓ ${r.data.created_count} questions extracted from PDF`);
      setActiveGroup(file.name || "all");
      await load();
    } catch (err) {
      showToast(err?.response?.data?.detail || "PDF upload failed", "error");
    } finally {
      setUploading(false); e.target.value="";
    }
  };

  // Grouping logic
  const groups = Array.from(new Set(questions.map(q => q.sub_topic || "general"))).sort();
  const filteredQuestions = activeGroup === "all"
    ? questions
    : questions.filter(q => (q.sub_topic || "general") === activeGroup);

  const handleCreateExam = async () => {
    if (!filteredQuestions.length) return;
    const emails = audience === "private"
      ? emailList.split(/[\n,]/).map(e=>e.trim().toLowerCase()).filter(Boolean)
      : [];
    if (audience === "private" && !emails.length) { setExamError("Add student emails for a private exam."); return; }
    setExamError(""); setExamResult(null); setCreatingExam(true);

    try {
      const questionIds = filteredQuestions.map(q => q.id);
      let code = examCode.trim().toUpperCase().replace(/[^A-Z0-9]+/g,"-");
      if (!code) {
        const slug = (activeGroup !== "all" && activeGroup !== "general" ? activeGroup.replace(/\.[^/.]+$/, "") : "BANK").toUpperCase().replace(/[^A-Z0-9]+/g,"-").slice(0, 8);
        code = `${slug}-${String(Math.floor(100+Math.random()*900))}`;
      }
      const title = examTitle.trim() || (activeGroup !== "all" && activeGroup !== "general" ? `${activeGroup.replace(/\.[^/.]+$/, "").replace(/[_]/g, " ")} Assessment` : "Question Bank Assessment");

      const res = await examAPI.createExam({
        code,
        title,
        question_ids: questionIds,
        student_emails: emails,
      });

      setExamResult(res.data);
      showToast(`🎉 Exam ${res.data.exam_code} created successfully!`);
    } catch (err) {
      setExamError(err?.response?.data?.detail || "Failed to create exam.");
    } finally {
      setCreatingExam(false);
    }
  };

  return (
    <div className="page-wrapper fade-in" style={{ maxWidth: 1200, margin: "0 auto" }}>
      <Toast {...toast} />
      <input type="file" accept=".csv" ref={csvRef} style={{display:"none"}} onChange={handleCSV} />
      <input type="file" accept=".pdf" ref={pdfRef} style={{display:"none"}} onChange={handlePDF} />

      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:"1rem", marginBottom:"1.5rem" }}>
        <div>
          <div className="badge badge-primary" style={{ marginBottom:"0.4rem" }}>Grouped Management</div>
          <h1 style={{ fontSize: "1.8rem", marginBottom:"0.2rem" }}>Question Bank & Extraction</h1>
          <p style={{ fontSize:"0.85rem", color: "var(--text-muted)" }}>Upload PDFs or CSVs to extract questions, view by source, and generate instant exams.</p>
        </div>
        <div style={{ display:"flex", gap:"0.6rem", flexWrap: "wrap" }}>
          <button className="btn btn-secondary" onClick={()=>csvRef.current.click()} disabled={uploading}>
            📄 Import CSV
          </button>
          <button className="btn btn-primary" onClick={()=>pdfRef.current.click()} disabled={uploading} style={{ background: "linear-gradient(135deg, #10b981, #3b82f6)", boxShadow: "0 4px 14px rgba(16,185,129,0.25)" }}>
            📑 Extract PDF
          </button>
          <button className="btn btn-secondary" onClick={load}>↺ Refresh</button>
        </div>
      </div>

      {uploading && (
        <div className="alert alert-info fade-in" style={{ marginBottom:"1.5rem", display: "flex", alignItems: "center", gap: "0.8rem" }}>
          <div className="spinner" /> <strong>Processing file with AI…</strong> Extracting MCQs and distractors.
        </div>
      )}

      {loading ? (
        <div style={{ textAlign:"center", padding:"4rem", color:"var(--text-muted)" }}>
          <div className="spinner" style={{ margin:"0 auto 1rem" }} />Loading question bank…
        </div>
      ) : questions.length === 0 ? (
        <div className="card" style={{ padding: 0 }}>
          <EmptyState
            icon="📚"
            title="Empty question bank"
            body="Click 'Extract PDF' to automatically parse MCQs from research papers or textbooks."
          />
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: "1.5rem", alignItems: "start" }}>
          {/* Sidebar Groups */}
          <div className="card" style={{ padding: "1.25rem", position: "sticky", top: "1.5rem" }}>
            <h3 style={{ fontSize: "1rem", marginBottom: "1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span>Sources</span>
              <span className="badge badge-muted" style={{ fontSize: "0.7rem" }}>{groups.length}</span>
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              <button
                onClick={() => { setActiveGroup("all"); setExamResult(null); }}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "0.6rem 0.8rem", borderRadius: 8, cursor: "pointer",
                  background: activeGroup === "all" ? "var(--primary-dark)" : "transparent",
                  color: activeGroup === "all" ? "#fff" : "var(--text)",
                  border: "none", textAlign: "left", fontSize: "0.85rem", fontWeight: activeGroup === "all" ? 600 : 400,
                  transition: "all 0.2s",
                }}
              >
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>📚 All Questions</span>
                <span style={{ opacity: 0.7, fontSize: "0.75rem" }}>{questions.length}</span>
              </button>

              {groups.map(g => {
                const count = questions.filter(q => (q.sub_topic || "general") === g).length;
                const isPdf = g.toLowerCase().endsWith(".pdf");
                const isCsv = g.toLowerCase().endsWith(".csv");
                const isAi  = g.toLowerCase().includes("ai generated");
                const icon  = isPdf ? "📑" : isCsv ? "📄" : isAi ? "⚡" : "📁";

                return (
                  <button
                    key={g}
                    onClick={() => { setActiveGroup(g); setExamResult(null); }}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "0.6rem 0.8rem", borderRadius: 8, cursor: "pointer",
                      background: activeGroup === g ? "var(--primary-dark)" : "rgba(255,255,255,0.02)",
                      color: activeGroup === g ? "#fff" : "var(--text)",
                      border: "1px solid rgba(255,255,255,0.05)", textAlign: "left", fontSize: "0.82rem", fontWeight: activeGroup === g ? 600 : 400,
                      transition: "all 0.2s",
                    }}
                    title={g}
                  >
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginRight: "0.5rem" }}>
                      {icon} {g}
                    </span>
                    <span style={{ opacity: 0.7, fontSize: "0.75rem", background: "rgba(0,0,0,0.2)", padding: "0.1rem 0.4rem", borderRadius: 10 }}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Group Content & Exam Creation */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {/* Active Group Header */}
            <div className="card" style={{ padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <span className="badge badge-primary" style={{ marginBottom: "0.3rem" }}>Active View</span>
                <h2 style={{ fontSize: "1.3rem", margin: 0 }}>
                  {activeGroup === "all" ? "All Question Bank Entries" : activeGroup}
                </h2>
              </div>
              <div className="badge badge-muted" style={{ fontSize: "0.9rem", padding: "0.4rem 0.8rem" }}>
                {filteredQuestions.length} Questions
              </div>
            </div>

            {/* Questions List (Cards with Options) */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {filteredQuestions.map((q, idx) => (
                <div key={q.id} className="card fade-in" style={{ padding: "1.25rem", overflow: "hidden" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.8rem" }}>
                    <span style={{
                      background: "var(--primary)", color: "#fff",
                      borderRadius: 6, width: 24, height: 24,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 700, fontSize: "0.75rem", flexShrink: 0,
                    }}>{idx + 1}</span>
                    <span className="badge badge-muted">{q.topic || "general"}</span>
                    {activeGroup === "all" && q.sub_topic && (
                      <span className="badge badge-secondary" style={{ marginLeft: "auto", textTransform: "none", letterSpacing: 0 }}>{q.sub_topic}</span>
                    )}
                  </div>

                  <p style={{ fontWeight: 500, fontSize: "0.95rem", lineHeight: 1.6, color: "var(--text)", marginBottom: "1rem" }}>
                    {q.prompt}
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
                    {[
                      ["A", q.option_a],
                      ["B", q.option_b],
                      ["C", q.option_c],
                      ["D", q.option_d],
                    ].map(([k, text]) => {
                      const isCorrect = k === q.correct_option;
                      return (
                        <div key={k} style={{
                          display: "flex", gap: "0.6rem", alignItems: "flex-start",
                          padding: "0.6rem 0.85rem", borderRadius: 8,
                          border: isCorrect ? "1.5px solid var(--success)" : "1px solid var(--border)",
                          background: isCorrect ? "rgba(16,185,129,0.08)" : "transparent",
                          color: isCorrect ? "var(--success)" : "var(--text-muted)",
                          fontSize: "0.85rem",
                        }}>
                          <strong style={{ flexShrink: 0 }}>{k}.</strong>
                          <span>{text}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Create Exam Card */}
            <div className="card fade-in" style={{ padding: "1.75rem", background: "linear-gradient(to bottom right, rgba(255,255,255,0.03), rgba(124,92,252,0.05))", border: "1px solid rgba(124,92,252,0.2)" }}>
              <div style={{ marginBottom: "1.25rem" }}>
                <span className="badge badge-primary" style={{ marginBottom: "0.4rem" }}>Instant Deployment</span>
                <h3 style={{ fontSize: "1.4rem", marginBottom: "0.2rem" }}>Create Live Exam from Active Group</h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", margin: 0 }}>
                  Generate an OTP and deploy these {filteredQuestions.length} questions instantly for candidate assessment.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
                <div className="form-group">
                  <label>Exam Title <span style={{ color: "var(--text-dim)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(auto if blank)</span></label>
                  <input
                    value={examTitle}
                    onChange={e => setExamTitle(e.target.value)}
                    placeholder={activeGroup !== "all" && activeGroup !== "general" ? `${activeGroup.replace(/\.[^/.]+$/, "")} Exam` : "Assessment Title"}
                  />
                </div>
                <div className="form-group">
                  <label>Exam Code <span style={{ color: "var(--text-dim)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(auto if blank)</span></label>
                  <input value={examCode} onChange={e => setExamCode(e.target.value)} placeholder="e.g. CS-MID-2026" />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: "1rem" }}>
                <label>Access Control</label>
                <select value={audience} onChange={e => setAudience(e.target.value)} style={{ maxWidth: 300 }}>
                  <option value="public">Public — Open to all candidates</option>
                  <option value="private">Private — Restricted to specified student emails</option>
                </select>
              </div>

              {audience === "private" && (
                <div className="form-group fade-in" style={{ marginBottom: "1.25rem" }}>
                  <label>Allowed Student Emails (comma-separated)</label>
                  <textarea
                    rows={3}
                    value={emailList}
                    onChange={e => setEmailList(e.target.value)}
                    placeholder="student1@university.edu, student2@university.edu"
                  />
                </div>
              )}

              <button
                className="btn btn-primary btn-lg"
                onClick={handleCreateExam}
                disabled={creatingExam || !filteredQuestions.length}
                style={{ background: "linear-gradient(135deg, #7c5cfc, #f4a261)", boxShadow: "0 4px 16px rgba(124,92,252,0.25)" }}
              >
                {creatingExam ? <><div className="spinner" />Creating Exam Session…</> : `🚀 Deploy Exam with ${filteredQuestions.length} Questions`}
              </button>

              {examError && <div className="alert alert-error fade-in" style={{ marginTop: "1rem" }}>{examError}</div>}

              {examResult && (
                <div className="fade-in" style={{ marginTop: "1.5rem", padding: "1.5rem", background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.25)", borderRadius: 14 }}>
                  <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--success)", marginBottom: "0.8rem", fontWeight: 700 }}>
                    ✓ Exam Session Deployed Successfully
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem", marginBottom: "1.25rem", fontSize: "0.9rem" }}>
                    <div><span style={{ color: "var(--text-muted)" }}>Exam Code: </span><strong style={{ color: "var(--text)", fontSize: "1.05rem" }}>{examResult.exam_code}</strong></div>
                    <div><span style={{ color: "var(--text-muted)" }}>Title: </span><strong style={{ color: "var(--text)" }}>{examResult.title}</strong></div>
                    <div><span style={{ color: "var(--text-muted)" }}>Questions: </span><strong style={{ color: "var(--text)" }}>{examResult.question_count}</strong></div>
                    <div><span style={{ color: "var(--text-muted)" }}>Mode: </span><strong style={{ color: "var(--text)" }}>{examResult.is_public ? "Public Access" : "Private Access"}</strong></div>
                  </div>
                  <div style={{ marginBottom: "0.4rem", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 600 }}>Candidate Verification OTP</div>
                  <div className="otp-display" style={{ margin: 0, fontSize: "2.2rem", padding: "1rem", letterSpacing: "0.3em" }}>{examResult.verification_code}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
