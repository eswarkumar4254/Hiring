/**
 * pages/admin/DesignPage.jsx
 * Manual Exam Builder & AI Distractor Auto-Generator.
 */
import { useState } from "react";
import { examAPI } from "../../services/api";
import { autoGenerateOptions } from "../../utils/groqClient";
import { Toast } from "../../components/shared/ui";
import { MermaidDiagram } from "../../components/shared/MermaidDiagram";

export default function DesignPage() {
  const [step, setStep] = useState(1); // 1: Setup, 2: Design
  const [examName, setExamName] = useState("");
  const [qty, setQty] = useState(5);
  const [questions, setQuestions] = useState([]);
  const [activeTab, setActiveTab] = useState(0);

  // AI Generation state per question
  const [aiLoading, setAiLoading] = useState({});
  const [aiError, setAiError] = useState({});

  // Question Bank Import modal state
  const [showBankModal, setShowBankModal] = useState(false);
  const [bankQuestions, setBankQuestions] = useState([]);
  const [searchBank, setSearchBank] = useState("");
  const [bankLoading, setBankLoading] = useState(false);

  // Publish state
  const [publishing, setPublishing] = useState(false);
  const [examCode, setExamCode] = useState("");
  const [audience, setAudience] = useState("public");
  const [emailList, setEmailList] = useState("");
  const [publishResult, setPublishResult] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ msg: "", type: "" });

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast({ msg: "", type: "" }), 3500); };

  const openBankModal = async () => {
    setShowBankModal(true);
    setBankLoading(true);
    try {
      const res = await examAPI.listQuestions();
      setBankQuestions(res.data || []);
    } catch {
      showToast("Failed to load question bank", "error");
    } finally {
      setBankLoading(false);
    }
  };

  const selectBankQuestion = (bq) => {
    updateQuestion(activeTab, "prompt", bq.prompt || "");
    updateQuestion(activeTab, "option_a", bq.option_a || "");
    updateQuestion(activeTab, "option_b", bq.option_b || "");
    updateQuestion(activeTab, "option_c", bq.option_c || "");
    updateQuestion(activeTab, "option_d", bq.option_d || "");
    if (bq.correct_option && ["A", "B", "C", "D"].includes(bq.correct_option)) {
      updateQuestion(activeTab, "correct_option", bq.correct_option);
    }
    setShowBankModal(false);
    showToast("✓ Imported question successfully!");
  };

  const handleStart = (e) => {
    e.preventDefault();
    if (!examName.trim()) { setError("Please enter an Exam Name."); return; }
    setError("");

    // Initialize blank question structures
    const initial = Array.from({ length: qty }, (_, i) => ({
      id: i + 1,
      prompt: "",
      option_a: "",
      option_b: "",
      option_c: "",
      option_d: "",
      correct_option: "A",
      diagram: "",
    }));
    setQuestions(initial);
    setStep(2);
  };

  const updateQuestion = (index, field, value) => {
    setQuestions(qs => qs.map((q, i) => i === index ? { ...q, [field]: value } : q));
  };

  const handleAiAutoFill = async (index) => {
    const q = questions[index];
    if (!q.prompt.trim()) {
      showToast("Please type a question prompt first!", "error");
      return;
    }

    setAiLoading(prev => ({ ...prev, [index]: true }));
    setAiError(prev => ({ ...prev, [index]: "" }));
    try {
      const res = await autoGenerateOptions({ questionPrompt: q.prompt, difficulty: "medium" });
      if (res?.is_valid_question === false) {
        const msg = `❌ AI Warning: ${res.invalid_reason || "Unsolvable or incomplete question prompt."}`;
        setAiError(prev => ({ ...prev, [index]: msg }));
        showToast(msg, "error");
        return;
      }
      if (res?.options) {
        updateQuestion(index, "option_a", res.options.A || q.option_a);
        updateQuestion(index, "option_b", res.options.B || q.option_b);
        updateQuestion(index, "option_c", res.options.C || q.option_c);
        updateQuestion(index, "option_d", res.options.D || q.option_d);
        if (res.correct_option && ["A", "B", "C", "D"].includes(res.correct_option)) {
          updateQuestion(index, "correct_option", res.correct_option);
        }
        showToast("✨ AI generated distractors & correct answer successfully!");
      }
    } catch (err) {
      setAiError(prev => ({ ...prev, [index]: `❌ AI Error: ${err.message || "Generation failed."}` }));
      showToast(err.message || "AI generation failed.", "error");
    } finally {
      setAiLoading(prev => ({ ...prev, [index]: false }));
    }
  };

  const handleDeploy = async () => {
    // Validate
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt.trim() || !q.option_a.trim() || !q.option_b.trim() || !q.option_c.trim() || !q.option_d.trim()) {
        setError(`Question ${i + 1} is missing fields. Please complete all prompts and options.`);
        setActiveTab(i);
        return;
      }
    }

    const emails = audience === "private"
      ? emailList.split(/[\n,]/).map(e => e.trim().toLowerCase()).filter(Boolean)
      : [];
    if (audience === "private" && !emails.length) { setError("Add student emails for a private exam."); return; }
    setError(""); setPublishResult(null); setPublishing(true);

    try {
      // 1. Bulk upload questions
      const qs = questions.map(q => ({
        prompt: q.prompt.trim() + (q.diagram ? `\n[[DIAGRAM_MERMAID]]${q.diagram}\n[[DIAGRAM_ALT]]Diagram` : ""),
        option_a: q.option_a.trim(),
        option_b: q.option_b.trim(),
        option_c: q.option_c.trim(),
        option_d: q.option_d.trim(),
        correct_option: q.correct_option,
        topic: examName.trim().toLowerCase(),
        sub_topic: `${examName.trim()} (Designed)`,
      }));

      const uploadRes = await examAPI.bulkUpload(qs);
      const questionIds = uploadRes.data?.question_ids || [];

      // 2. Create exam
      let code = examCode.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "-");
      if (!code) {
        const slug = examName.toUpperCase().replace(/[^A-Z0-9]+/g, "-").slice(0, 8);
        code = `${slug}-${String(Math.floor(100 + Math.random() * 900))}`;
      }

      const res = await examAPI.createExam({
        code,
        title: examName.trim(),
        question_ids: questionIds,
        student_emails: emails,
      });

      setPublishResult(res.data);
      showToast(`🎉 Exam ${res.data.exam_code} deployed successfully!`);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Deployment failed.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="page-wrapper fade-in" style={{ maxWidth: 1100, margin: "0 auto" }}>
      <Toast {...toast} />

      <div style={{ marginBottom: "1.5rem" }}>
        <div className="badge badge-primary" style={{ marginBottom: "0.4rem" }}>Interactive Builder</div>
        <h1 style={{ fontSize: "1.8rem", marginBottom: "0.2rem" }}>Design Exam & Questions</h1>
        <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Manually build your assessment structure, leverage AI distractor auto-generation, and deploy instantly.</p>
      </div>

      {step === 1 && (
        <div className="card fade-in" style={{ padding: "2rem", maxWidth: 600, margin: "0 auto" }}>
          <h2 style={{ fontSize: "1.3rem", marginBottom: "0.4rem" }}>Step 1: Assessment Configuration</h2>
          <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>Define the exam metadata and target question quantity.</p>

          <form onSubmit={handleStart} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div className="form-group">
              <label>Exam Title</label>
              <input
                value={examName}
                onChange={e => setExamName(e.target.value)}
                placeholder="e.g. Advanced Operating Systems Midterm"
                required
              />
            </div>

            <div className="form-group">
              <label>Number of Questions</label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.8rem", marginTop: "0.25rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setQty(v => Math.max(1, v - 1))}>−</button>
                <span style={{ minWidth: 40, textAlign: "center", fontWeight: 800, fontSize: "1.2rem" }}>{qty}</span>
                <button type="button" className="btn btn-secondary" onClick={() => setQty(v => Math.min(25, v + 1))}>+</button>
              </div>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <button type="submit" className="btn btn-primary btn-lg btn-full" style={{ marginTop: "0.5rem" }}>
              Start Designing Questions →
            </button>
          </form>
        </div>
      )}

      {step === 2 && (
        <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Header Bar */}
          <div className="card" style={{ padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <span className="badge badge-primary" style={{ marginBottom: "0.3rem" }}>Active Project</span>
              <h2 style={{ fontSize: "1.3rem", margin: 0 }}>{examName}</h2>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
              <span className="badge badge-muted">{qty} Questions Total</span>
              <button className="btn btn-secondary btn-sm" onClick={() => setStep(1)}>⚙️ Reconfigure</button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "1.5rem", alignItems: "start" }}>
            {/* Question Selector Tabs */}
            <div className="card" style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "0.4rem", position: "sticky", top: "1.5rem" }}>
              <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-dim)", marginBottom: "0.5rem", paddingLeft: "0.4rem", fontWeight: 700 }}>
                Questions List
              </div>
              {questions.map((q, idx) => {
                const isComplete = q.prompt.trim() && q.option_a.trim() && q.option_b.trim() && q.option_c.trim() && q.option_d.trim();
                return (
                  <button
                    key={q.id}
                    onClick={() => handleTabSwitch(idx)}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "0.6rem 0.8rem", borderRadius: 8, cursor: "pointer",
                      background: activeTab === idx ? "var(--primary)" : "transparent",
                      color: activeTab === idx ? "#fff" : "var(--text)",
                      border: "none", textAlign: "left", fontSize: "0.85rem", fontWeight: activeTab === idx ? 600 : 400,
                      transition: "all 0.2s",
                    }}
                  >
                    <span>Question {idx + 1}</span>
                    <span style={{ fontSize: "0.75rem", color: activeTab === idx ? "#fff" : isComplete ? "var(--success)" : "var(--text-dim)" }}>
                      {isComplete ? "✓" : "✎"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Question Editor */}
            <div className="card fade-in" style={{ padding: "1.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.8rem", marginBottom: "1.25rem" }}>
                <h3 style={{ fontSize: "1.2rem", margin: 0 }}>Editing Question {activeTab + 1}</h3>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <button className="btn btn-secondary btn-sm" onClick={openBankModal}>
                    📥 Import from Bank
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleAiAutoFill(activeTab)}
                    disabled={aiLoading[activeTab]}
                    style={{ background: "linear-gradient(135deg, #7c5cfc, #f4a261)", boxShadow: "0 4px 12px rgba(124,92,252,0.25)" }}
                  >
                    {aiLoading[activeTab] ? <><div className="spinner" />Generating Options…</> : "✨ AI Auto-Generate Options"}
                  </button>
                </div>
              </div>

              {aiError[activeTab] && (
                <div className="alert alert-error fade-in" style={{ marginBottom: "1.25rem", padding: "0.8rem 1rem", fontSize: "0.88rem" }}>
                  {aiError[activeTab]}
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                {/* Prompt */}
                <div className="form-group">
                  <label>Question Prompt</label>
                  <textarea
                    rows={3}
                    value={questions[activeTab].prompt}
                    onChange={e => updateQuestion(activeTab, "prompt", e.target.value)}
                    placeholder="Type your exam question here..."
                    required
                  />
                </div>

                {/* Optional Mermaid/Diagram */}
                <div className="form-group">
                  <label>Mermaid Diagram Code <span style={{ color: "var(--text-dim)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(optional)</span></label>
                  <textarea
                    rows={2}
                    value={questions[activeTab].diagram}
                    onChange={e => updateQuestion(activeTab, "diagram", e.target.value)}
                    placeholder="flowchart TD&#10;  A[Start] --> B[Process]"
                  />
                  {questions[activeTab].diagram && (
                    <div style={{ marginTop: "1rem", padding: "1rem", background: "rgba(0,0,0,0.2)", borderRadius: 8 }}>
                      <MermaidDiagram code={questions[activeTab].diagram} id={`preview-${activeTab}`} />
                    </div>
                  )}
                </div>

                {/* Options grid */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  {["A", "B", "C", "D"].map(optKey => {
                    const fieldName = `option_${optKey.toLowerCase()}`;
                    const isCorrect = questions[activeTab].correct_option === optKey;
                    return (
                      <div key={optKey} className="form-group" style={{ margin: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                          <label style={{ margin: 0 }}>Option {optKey}</label>
                          <label style={{ display: "flex", alignItems: "center", gap: "0.3rem", cursor: "pointer", fontSize: "0.75rem", color: isCorrect ? "var(--success)" : "var(--text-dim)" }}>
                            <input
                              type="radio"
                              name={`correct-${activeTab}`}
                              checked={isCorrect}
                              onChange={() => updateQuestion(activeTab, "correct_option", optKey)}
                              style={{ cursor: "pointer" }}
                            />
                            Correct
                          </label>
                        </div>
                        <input
                          value={questions[activeTab][fieldName]}
                          onChange={e => updateQuestion(activeTab, fieldName, e.target.value)}
                          placeholder={`Option ${optKey} text...`}
                          style={{
                            borderColor: isCorrect ? "var(--success)" : undefined,
                            background: isCorrect ? "rgba(16,185,129,0.05)" : undefined,
                          }}
                          required
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Navigation Footer */}
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)" }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => handleTabSwitch(activeTab - 1)}
                  disabled={activeTab === 0}
                >
                  ← Previous Question
                </button>
                {activeTab < questions.length - 1 ? (
                  <button
                    className="btn btn-primary"
                    onClick={() => handleTabSwitch(activeTab + 1)}
                  >
                    Next Question →
                  </button>
                ) : (
                  <span className="badge badge-success" style={{ display: "flex", alignItems: "center" }}>✓ All questions drafted</span>
                )}
              </div>
            </div>
          </div>

          {/* Create Exam & Deploy Card */}
          <div className="card fade-in" style={{ padding: "1.75rem", background: "linear-gradient(to bottom right, rgba(255,255,255,0.03), rgba(16,185,129,0.05))", border: "1px solid rgba(16,185,129,0.2)" }}>
            <div style={{ marginBottom: "1.25rem" }}>
              <span className="badge badge-primary" style={{ marginBottom: "0.4rem" }}>Final Deployment</span>
              <h3 style={{ fontSize: "1.4rem", marginBottom: "0.2rem" }}>Deploy Designed Exam & Generate OTP</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", margin: 0 }}>
                Save all {qty} designed questions to the question bank and launch the live exam session.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
              <div className="form-group">
                <label>Exam Code <span style={{ color: "var(--text-dim)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(auto if blank)</span></label>
                <input value={examCode} onChange={e => setExamCode(e.target.value)} placeholder="e.g. OS-MID-2026" />
              </div>
              <div className="form-group">
                <label>Audience Mode</label>
                <select value={audience} onChange={e => setAudience(e.target.value)}>
                  <option value="public">Public — Open to all candidates</option>
                  <option value="private">Private — Restricted to specified student emails</option>
                </select>
              </div>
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

            {error && <div className="alert alert-error" style={{ marginBottom: "1rem" }}>{error}</div>}

            <button
              className="btn btn-primary btn-lg"
              onClick={handleDeploy}
              disabled={publishing}
              style={{ background: "linear-gradient(135deg, #10b981, #3b82f6)", boxShadow: "0 4px 16px rgba(16,185,129,0.25)" }}
            >
              {publishing ? <><div className="spinner" />Deploying Assessment Session…</> : `🚀 Deploy Live Exam (${qty} Questions)`}
            </button>

            {publishResult && (
              <div className="fade-in" style={{ marginTop: "1.5rem", padding: "1.5rem", background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.25)", borderRadius: 14 }}>
                <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--success)", marginBottom: "0.8rem", fontWeight: 700 }}>
                  ✓ Exam Deployed Successfully
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem", marginBottom: "1.25rem", fontSize: "0.9rem" }}>
                  <div><span style={{ color: "var(--text-muted)" }}>Exam Code: </span><strong style={{ color: "var(--text)", fontSize: "1.05rem" }}>{publishResult.exam_code}</strong></div>
                  <div><span style={{ color: "var(--text-muted)" }}>Title: </span><strong style={{ color: "var(--text)" }}>{publishResult.title}</strong></div>
                  <div><span style={{ color: "var(--text-muted)" }}>Questions: </span><strong style={{ color: "var(--text)" }}>{publishResult.question_count}</strong></div>
                  <div><span style={{ color: "var(--text-muted)" }}>Mode: </span><strong style={{ color: "var(--text)" }}>{publishResult.is_public ? "Public Access" : "Private Access"}</strong></div>
                </div>
                <div style={{ marginBottom: "0.4rem", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 600 }}>Candidate Verification OTP</div>
                <div className="otp-display" style={{ margin: 0, fontSize: "2.2rem", padding: "1rem", letterSpacing: "0.3em" }}>{publishResult.verification_code}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {showBankModal && (
        <div className="modal-overlay" style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
          <div className="card fade-in" style={{ background: "var(--bg-card)", width: "100%", maxWidth: 750, maxHeight: "85vh", display: "flex", flexDirection: "column", padding: "1.75rem", borderRadius: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.25rem", margin: 0 }}>Import from Question Bank</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowBankModal(false)}>✕ Close</button>
            </div>
            <input
              value={searchBank}
              onChange={e => setSearchBank(e.target.value)}
              placeholder="🔍 Search questions by prompt or topic..."
              style={{ marginBottom: "1rem" }}
            />
            <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.8rem", flex: 1, paddingRight: "0.5rem" }}>
              {bankLoading ? (
                <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}><div className="spinner" style={{ margin: "0 auto 1rem" }} />Loading questions...</div>
              ) : bankQuestions.filter(q => q.prompt?.toLowerCase().includes(searchBank.toLowerCase()) || q.topic?.toLowerCase().includes(searchBank.toLowerCase())).length === 0 ? (
                <div style={{ textAlign: "center", padding: "3rem", color: "var(--text-muted)" }}>No matching questions found.</div>
              ) : (
                bankQuestions.filter(q => q.prompt?.toLowerCase().includes(searchBank.toLowerCase()) || q.topic?.toLowerCase().includes(searchBank.toLowerCase())).map(bq => (
                  <div key={bq.id} onClick={() => selectBankQuestion(bq)} className="card" style={{ padding: "1rem", cursor: "pointer", border: "1px solid var(--border)", transition: "border-color 0.2s" }} onMouseOver={e => e.currentTarget.style.borderColor = "var(--primary)"} onMouseOut={e => e.currentTarget.style.borderColor = "var(--border)"}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                      <span className="badge badge-muted">{bq.topic || "general"}</span>
                      <span className="badge badge-secondary" style={{ fontSize: "0.7rem", textTransform: "none", letterSpacing: 0 }}>{bq.sub_topic || "Bank"}</span>
                    </div>
                    <p style={{ fontWeight: 500, fontSize: "0.9rem", margin: 0, color: "var(--text)" }}>{bq.prompt}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

