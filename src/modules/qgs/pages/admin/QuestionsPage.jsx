import React, { useEffect, useRef, useState } from "react";
import qgsService from "../../services/qgsService";

export default function QuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeGroup, setActiveGroup] = useState("all");
  const [search, setSearch] = useState("");

  const csvRef = useRef(null);
  const pdfRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await qgsService.listQuestions();
      setQuestions(r.data || r);
    } catch {
      alert("Failed to load questions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCSV = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const r = await qgsService.uploadCSV(file);
      alert(`Successfully imported questions from CSV`);
      await load();
    } catch (err) {
      alert("CSV upload failed");
    } finally {
      setUploading(false); e.target.value="";
    }
  };

  const handlePDF = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const r = await qgsService.uploadPDF(file);
      alert(`Successfully extracted questions from PDF`);
      await load();
    } catch (err) {
      alert("PDF upload failed");
    } finally {
      setUploading(false); e.target.value="";
    }
  };

  const groups = Array.from(new Set(questions.map(q => q.sub_topic || "general"))).sort();
  const filteredQuestions = (activeGroup === "all" ? questions : questions.filter(q => (q.sub_topic || "general") === activeGroup))
    .filter(q => q.prompt.toLowerCase().includes(search.toLowerCase()));

  const theme = {
    bg: '#f8fafc',
    card: '#ffffff',
    primary: '#4f46e5',
    text: '#0f172a',
    textMuted: '#64748b',
    border: '#e2e8f0',
    accent: '#f1f5f9'
  }

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, padding: '40px' }}>
      <header style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: theme.text, margin: 0 }}>Question Bank</h1>
          <p style={{ color: theme.textMuted }}>Manage your assessment repository and extract questions from documents.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={()=>csvRef.current.click()} style={SecondaryButtonStyle(theme)}>📄 Import CSV</button>
          <button onClick={()=>pdfRef.current.click()} style={{ ...SecondaryButtonStyle(theme), background: theme.primary, color: 'white', border: 'none' }}>📑 Extract PDF</button>
          <button onClick={load} style={SecondaryButtonStyle(theme)}>↺ Refresh</button>
        </div>
      </header>

      <input type="file" accept=".csv" ref={csvRef} style={{display:"none"}} onChange={handleCSV} />
      <input type="file" accept=".pdf" ref={pdfRef} style={{display:"none"}} onChange={handlePDF} />

      {uploading && (
        <div style={{ padding: '16px', background: '#dbeafe', borderRadius: '12px', marginBottom: '24px', color: '#1e40af', fontWeight: 600 }}>
          Processing document with AI. This may take a moment...
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', gap: '32px' }}>
        {/* Sidebar Groups */}
        <div style={{ background: theme.card, padding: '16px', borderRadius: '12px', border: `1px solid ${theme.border}`, alignSelf: 'start' }}>
          <p style={{ fontSize: '11px', fontWeight: 800, color: theme.textMuted, textTransform: 'uppercase', marginBottom: '16px', paddingLeft: '8px' }}>Sources</p>
          <div onClick={()=>setActiveGroup('all')} style={GroupItemStyle(activeGroup === 'all', theme)}>
            <span>All Questions</span>
            <span style={BadgeStyle(activeGroup === 'all', theme)}>{questions.length}</span>
          </div>
          {groups.map(g => (
            <div key={g} onClick={()=>setActiveGroup(g)} style={GroupItemStyle(activeGroup === g, theme)}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g}</span>
              <span style={BadgeStyle(activeGroup === g, theme)}>{questions.filter(q=>q.sub_topic===g).length}</span>
            </div>
          ))}
        </div>

        {/* Content */}
        <div>
          <div style={{ marginBottom: '24px', display: 'flex', gap: '16px' }}>
            <input placeholder="Search questions..." value={search} onChange={e=>setSearch(e.target.value)} style={SearchInputStyle(theme)} />
          </div>

          {loading ? <p>Loading...</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {filteredQuestions.map((q, idx) => (
                <div key={q.id} style={{ background: theme.card, padding: '24px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: theme.primary, background: theme.accent, padding: '4px 8px', borderRadius: '4px' }}>{q.topic.toUpperCase()}</span>
                    <span style={{ fontSize: '11px', color: theme.textMuted }}>{q.sub_topic}</span>
                  </div>
                  <p style={{ fontWeight: 600, fontSize: '15px', marginBottom: '20px', lineHeight: 1.5 }}>{q.prompt}</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    {['A', 'B', 'C', 'D'].map(key => {
                      const isCorrect = q.correct_option === key
                      return (
                        <div key={key} style={{ 
                          padding: '12px 16px', borderRadius: '10px', fontSize: '13px',
                          border: `1px solid ${isCorrect ? '#10b981' : theme.border}`,
                          background: isCorrect ? '#f0fdf4' : 'transparent',
                          color: isCorrect ? '#166534' : theme.text,
                          display: 'flex', gap: '8px'
                        }}>
                          <strong>{key}.</strong> {q[`option_${key.toLowerCase()}`]}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const GroupItemStyle = (active, t) => ({
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  padding: '10px 12px', borderRadius: '8px', cursor: 'pointer', marginBottom: '4px',
  background: active ? t.accent : 'transparent',
  color: active ? t.primary : t.text,
  fontWeight: active ? 700 : 500, fontSize: '14px'
})

const BadgeStyle = (active, t) => ({
  fontSize: '10px', background: active ? t.primary : t.border, color: active ? 'white' : t.textMuted,
  padding: '2px 6px', borderRadius: '100px'
})

const SearchInputStyle = (t) => ({
  flex: 1, padding: '12px 20px', borderRadius: '100px', border: `1px solid ${t.border}`, background: 'white', outline: 'none'
})

const SecondaryButtonStyle = (t) => ({ padding: '10px 20px', borderRadius: '10px', background: 'white', border: `1px solid ${t.border}`, color: t.text, fontWeight: 600, cursor: 'pointer', fontSize: '13px' })
