import React, { useRef, useState, useEffect } from "react";
import qgsService from "../../services/qgsService";
import { useAuth } from "../../../../context/AuthContext";
import { SYLLABUS_MAP, CORPORATE_TRACKS, EDUCATION_TRACKS } from "../../utils/constants";

export default function GeneratePage() {
  const { user, loading: authLoading } = useAuth();
  const isEducational = user?.tenant_type?.toLowerCase() === 'educational';
  
  const [topics,      setTopics]      = useState("");
  const [qty,         setQty]         = useState(8);
  const [difficulty,  setDifficulty]  = useState("medium");
  const [examType,    setExamType]    = useState("");
  const [customTitle, setCustomTitle] = useState("");

  const [generating, setGenerating] = useState(false);
  const [exam,       setExam]       = useState(null);
  const [error,      setError]      = useState("");

  const theme = {
    bg: '#f8fafc',
    card: '#ffffff',
    primary: '#4f46e5',
    text: '#0f172a',
    textMuted: '#64748b',
    border: '#e2e8f0',
    accent: '#f1f5f9'
  }

  useEffect(() => {
    if (!authLoading && user) {
      const tracks = isEducational ? EDUCATION_TRACKS : CORPORATE_TRACKS;
      const firstTrack = Object.keys(tracks)[0];
      setExamType(firstTrack);
      setTopics(SYLLABUS_MAP[firstTrack] || "");
    }
  }, [user, authLoading, isEducational]);

  const generate = async () => {
    if (!topics.trim()) { setError("Enter at least one topic."); return; }
    setError(""); setExam(null); setGenerating(true);

    try {
      const res = await qgsService.previewGenerate({
        topic: topics,
        question_count: qty,
        difficulty: difficulty,
        admin_request: `Exam Type: ${examType}. ${customTitle ? 'Title: ' + customTitle : ''}`
      });
      setExam(res.data || res);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const saveToBank = async () => {
    if (!exam) return;
    try {
      const qs = exam.questions.map(q => ({
        prompt: q.question,
        option_a: q.options.A,
        option_b: q.options.B,
        option_c: q.options.C,
        option_d: q.options.D,
        correct_option: q.correct_answer,
        topic: topics,
        sub_topic: "AI Generated"
      }));
      await qgsService.bulkUpload(qs);
      alert("Questions saved to bank successfully!");
    } catch (err) {
      alert("Failed to save questions to bank.");
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, padding: '40px' }}>
      <header style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: theme.text }}>AI MCQ Generator</h1>
        <p style={{ color: theme.textMuted }}>Powered by Llama 3.3 · Specialized for {isEducational ? 'Academic' : 'Corporate'} tracks.</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '32px', alignItems: 'start' }}>
        {/* Configuration */}
        <div style={{ background: theme.card, padding: '32px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <label style={LabelStyle(theme)}>Target Track / Subject</label>
              <select value={examType} onChange={e=>setExamType(e.target.value)} style={InputStyle(theme)}>
                {Object.keys(isEducational ? EDUCATION_TRACKS : CORPORATE_TRACKS).map(t=><option key={t}>{t}</option>)}
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label style={LabelStyle(theme)}>Topics (comma-separated)</label>
                <button onClick={() => setTopics(SYLLABUS_MAP[examType] || "")} style={{ background: 'none', border: 'none', color: theme.primary, fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>💡 Use Default Syllabus</button>
              </div>
              <textarea rows="3" value={topics} onChange={e=>setTopics(e.target.value)} style={InputStyle(theme)} placeholder="e.g. React, Hooks, Context API" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={LabelStyle(theme)}>Difficulty</label>
                <select value={difficulty} onChange={e=>setDifficulty(e.target.value)} style={InputStyle(theme)}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                  <option value="expert">Expert</option>
                </select>
              </div>
              <div>
                <label style={LabelStyle(theme)}>Question Count</label>
                <input type="number" min="1" max="20" value={qty} onChange={e=>setQty(parseInt(e.target.value))} style={InputStyle(theme)} />
              </div>
            </div>

            {error && <div style={{ color: '#ef4444', fontSize: '13px', fontWeight: 600 }}>{error}</div>}

            <button onClick={generate} disabled={generating} style={PrimaryButtonStyle(theme)}>
              {generating ? '✨ Generating Questions...' : '🚀 Generate Assessment'}
            </button>
          </div>
        </div>

        {/* Preview / Results */}
        <div>
          {exam ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ background: '#dcfce7', border: '1px solid #86efac', padding: '16px', borderRadius: '12px', color: '#166534', fontWeight: 600 }}>
                ✓ {exam.questions.length} Questions Generated Successfully
              </div>
              <div style={{ background: theme.card, padding: '24px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>{exam.exam_title}</h3>
                <p style={{ fontSize: '14px', color: theme.textMuted, marginBottom: '24px' }}>Review the generated questions below. You can save these to your Question Bank or deploy them as a new exam.</p>
                <button onClick={saveToBank} style={{ ...PrimaryButtonStyle(theme), background: theme.text }}>Save to Question Bank</button>
              </div>
              
              {exam.questions.map((q, i) => (
                <div key={i} style={{ background: theme.card, padding: '24px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                    <span style={{ background: theme.primary, color: 'white', width: '24px', height: '24px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 800 }}>{i+1}</span>
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>{q.question}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {Object.entries(q.options).map(([key, val]) => (
                      <div key={key} style={{ padding: '8px 12px', borderRadius: '8px', border: `1px solid ${theme.border}`, fontSize: '12px', background: q.correct_answer === key ? '#f0fdf4' : 'transparent', color: q.correct_answer === key ? '#166534' : theme.text }}>
                        <strong>{key}:</strong> {val}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ height: '100%', border: `2px dashed ${theme.border}`, borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px', textAlign: 'center', color: theme.textMuted }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚡</div>
              <p style={{ fontWeight: 600 }}>No Preview Available</p>
              <p style={{ fontSize: '13px' }}>Configure your track and topics on the left to generate an instant assessment.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const LabelStyle = (t) => ({ fontSize: '11px', fontWeight: 800, color: t.textMuted, textTransform: 'uppercase', marginBottom: '8px', display: 'block' })
const InputStyle = (t) => ({ width: '100%', padding: '12px 16px', borderRadius: '10px', border: `1px solid ${t.border}`, background: '#fcfcfd', fontSize: '14px', outline: 'none', fontFamily: 'inherit' })
const PrimaryButtonStyle = (t) => ({ width: '100%', padding: '14px', borderRadius: '10px', background: t.primary, color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: '14px' })
