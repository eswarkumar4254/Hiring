import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import qgsService from '../../services/qgsService'
import { useAuth } from '../../../../context/AuthContext'

export default function DesignPage() {
  const [step, setStep] = useState(1) // 1: Setup, 2: Design
  const [examName, setExamName] = useState("")
  const [qty, setQty] = useState(5)
  const [questions, setQuestions] = useState([])
  const [activeTab, setActiveTab] = useState(0)
  
  const [aiLoading, setAiLoading] = useState({})
  const [showBankModal, setShowBankModal] = useState(false)
  const [bankQuestions, setBankQuestions] = useState([])
  const [searchBank, setSearchBank] = useState("")
  const [bankLoading, setBankLoading] = useState(false)
  
  const [publishing, setPublishing] = useState(false)
  const [examCode, setExamCode] = useState("")
  const [audience, setAudience] = useState("public")
  const [emailList, setEmailList] = useState("")
  const [publishResult, setPublishResult] = useState(null)
  const [error, setError] = useState("")

  const navigate = useNavigate()
  const { token } = useAuth()

  const openBankModal = async () => {
    setShowBankModal(true)
    setBankLoading(true)
    try {
      const res = await qgsService.listQuestions()
      setBankQuestions(res.data || res)
    } catch (err) {
      alert("Failed to load question bank")
    } finally {
      setBankLoading(false)
    }
  }

  const selectBankQuestion = (bq) => {
    updateQuestion(activeTab, "prompt", bq.prompt || "")
    updateQuestion(activeTab, "option_a", bq.option_a || "")
    updateQuestion(activeTab, "option_b", bq.option_b || "")
    updateQuestion(activeTab, "option_c", bq.option_c || "")
    updateQuestion(activeTab, "option_d", bq.option_d || "")
    if (bq.correct_option) updateQuestion(activeTab, "correct_option", bq.correct_option)
    setShowBankModal(false)
  }

  const handleStart = (e) => {
    e.preventDefault()
    if (!examName.trim()) { setError("Please enter an Exam Name."); return; }
    setError("")
    const initial = Array.from({ length: qty }, (_, i) => ({
      id: i + 1,
      prompt: "",
      option_a: "",
      option_b: "",
      option_c: "",
      option_d: "",
      correct_option: "A"
    }))
    setQuestions(initial)
    setStep(2)
  }

  const updateQuestion = (index, field, value) => {
    setQuestions(qs => qs.map((q, i) => i === index ? { ...q, [field]: value } : q))
  }

  const handleAiAutoFill = async (index) => {
    const q = questions[index]
    if (!q.prompt.trim()) { alert("Please type a question prompt first!"); return; }

    setAiLoading(prev => ({ ...prev, [index]: true }))
    try {
      const res = await qgsService.autoFillDistractors({
        prompt: q.prompt,
        difficulty: "medium"
      })
      const gen = res.data || res
      if (gen && gen.is_valid_question) {
        updateQuestion(index, "option_a", gen.options.A)
        updateQuestion(index, "option_b", gen.options.B)
        updateQuestion(index, "option_c", gen.options.C)
        updateQuestion(index, "option_d", gen.options.D)
        updateQuestion(index, "correct_option", gen.correct_option)
        updateQuestion(index, "explanation", gen.reasoning_scratchpad)
      } else if (gen && gen.invalid_reason) {
        alert("AI Warning: " + gen.invalid_reason)
      }
    } catch (err) {
      alert("AI Generation failed: " + err.message)
    } finally {
      setAiLoading(prev => ({ ...prev, [index]: false }))
    }
  }

  const handleDeploy = async () => {
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      if (!q.prompt.trim() || !q.option_a.trim() || !q.option_b.trim()) {
        setError(`Question ${i + 1} is incomplete.`);
        setActiveTab(i);
        return;
      }
    }

    const emails = audience === "private" ? emailList.split(/[\n,]/).map(e => e.trim()).filter(Boolean) : []
    setError(""); setPublishing(true)

    try {
      const qs = questions.map(q => ({
        prompt: q.prompt.trim(),
        option_a: q.option_a.trim(),
        option_b: q.option_b.trim(),
        option_c: q.option_c.trim(),
        option_d: q.option_d.trim(),
        correct_option: q.correct_option,
        topic: examName.trim(),
        sub_topic: "Designed"
      }))

      const uploadRes = await qgsService.bulkUpload(qs)
      const qids = uploadRes.data?.question_ids || uploadRes.question_ids

      const res = await qgsService.createExam({
        code: examCode || `EX-${Math.random().toString(36).substring(7).toUpperCase()}`,
        title: examName,
        question_ids: qids,
        student_emails: emails
      })

      setPublishResult(res.data || res)
      alert("Exam deployed successfully!")
    } catch (err) {
      setError(err.message || "Deployment failed")
    } finally {
      setPublishing(false)
    }
  }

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
      <header style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: theme.text }}>Design Assessment</h1>
        <p style={{ color: theme.textMuted }}>Manual question builder with AI-assisted option generation.</p>
      </header>

      {step === 1 ? (
        <div style={{ maxWidth: '500px', background: theme.card, padding: '32px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '24px' }}>Assessment Setup</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={LabelStyle(theme)}>Exam Title</label>
              <input value={examName} onChange={e=>setExamName(e.target.value)} style={InputStyle(theme)} placeholder="e.g. React Fundamentals" />
            </div>
            <div>
              <label style={LabelStyle(theme)}>Number of Questions</label>
              <input type="number" value={qty} onChange={e=>setQty(parseInt(e.target.value))} style={InputStyle(theme)} min="1" max="50" />
            </div>
            {error && <p style={{ color: '#ef4444', fontSize: '13px' }}>{error}</p>}
            <button onClick={handleStart} style={PrimaryButtonStyle(theme)}>Start Designing</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', gap: '32px' }}>
          {/* Sidebar Tabs */}
          <div style={{ background: theme.card, padding: '16px', borderRadius: '12px', border: `1px solid ${theme.border}`, alignSelf: 'start' }}>
            <p style={{ fontSize: '11px', fontWeight: 800, color: theme.textMuted, textTransform: 'uppercase', marginBottom: '16px', paddingLeft: '8px' }}>Questions</p>
            {questions.map((q, idx) => (
              <div key={q.id} onClick={()=>setActiveTab(idx)} style={{ 
                padding: '10px 12px', borderRadius: '8px', cursor: 'pointer', marginBottom: '4px',
                background: activeTab === idx ? theme.accent : 'transparent',
                color: activeTab === idx ? theme.primary : theme.text,
                fontWeight: activeTab === idx ? 700 : 500, fontSize: '14px'
              }}>
                Question {idx + 1}
              </div>
            ))}
          </div>

          {/* Editor */}
          <div style={{ background: theme.card, padding: '32px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Editing Question {activeTab + 1}</h3>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={openBankModal} style={SecondaryButtonStyle(theme)}>Import from Bank</button>
                <button onClick={()=>handleAiAutoFill(activeTab)} disabled={aiLoading[activeTab]} style={{ ...PrimaryButtonStyle(theme), width: 'auto', padding: '10px 20px' }}>
                  {aiLoading[activeTab] ? 'Generating...' : '✨ AI Auto-Fill Options'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <label style={LabelStyle(theme)}>Question Prompt</label>
                <textarea rows="4" value={questions[activeTab].prompt} onChange={e=>updateQuestion(activeTab, "prompt", e.target.value)} style={InputStyle(theme)} placeholder="Enter the question text..." />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {['A', 'B', 'C', 'D'].map(key => (
                  <div key={key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <label style={LabelStyle(theme)}>Option {key}</label>
                      <label style={{ fontSize: '12px', color: theme.textMuted, display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                        <input type="radio" checked={questions[activeTab].correct_option === key} onChange={()=>updateQuestion(activeTab, "correct_option", key)} /> Correct
                      </label>
                    </div>
                    <textarea rows="2" value={questions[activeTab][`option_${key.toLowerCase()}`]} onChange={e=>updateQuestion(activeTab, `option_${key.toLowerCase()}`, e.target.value)} style={InputStyle(theme)} />
                  </div>
                ))}
              </div>

              <div>
                <label style={LabelStyle(theme)}>Explanation / Reasoning</label>
                <textarea rows="3" value={questions[activeTab].explanation || ""} onChange={e=>updateQuestion(activeTab, "explanation", e.target.value)} style={{ ...InputStyle(theme), background: '#fefce8', border: '1px solid #fef08a' }} placeholder="Explain why the correct answer is right..." />
              </div>
            </div>

            <div style={{ marginTop: '48px', paddingTop: '32px', borderTop: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between' }}>
              <button onClick={()=>setActiveTab(Math.max(0, activeTab-1))} disabled={activeTab===0} style={SecondaryButtonStyle(theme)}>Previous</button>
              {activeTab < questions.length - 1 ? (
                <button onClick={()=>setActiveTab(activeTab+1)} style={PrimaryButtonStyle(theme, true)}>Next Question</button>
              ) : (
                <button onClick={handleDeploy} disabled={publishing} style={{ ...PrimaryButtonStyle(theme, true), background: '#10b981' }}>{publishing ? 'Deploying...' : '🚀 Deploy Assessment'}</button>
              )}
            </div>
          </div>
        </div>
      )}

      {showBankModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', width: '600px', maxHeight: '80vh', borderRadius: '16px', padding: '32px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Question Bank</h3>
              <button onClick={()=>setShowBankModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '20px' }}>×</button>
            </div>
            <input placeholder="Search bank..." value={searchBank} onChange={e=>setSearchBank(e.target.value)} style={{ ...InputStyle(theme), marginBottom: '20px' }} />
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {bankLoading ? <p>Loading...</p> : bankQuestions.filter(q => q.prompt.toLowerCase().includes(searchBank.toLowerCase())).map(bq => (
                <div key={bq.id} onClick={()=>selectBankQuestion(bq)} style={{ padding: '16px', border: `1px solid ${theme.border}`, borderRadius: '12px', marginBottom: '12px', cursor: 'pointer' }}>
                  <p style={{ fontSize: '14px', fontWeight: 600, margin: 0 }}>{bq.prompt}</p>
                  <p style={{ fontSize: '11px', color: theme.textMuted, marginTop: '4px' }}>{bq.topic}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const LabelStyle = (t) => ({ fontSize: '11px', fontWeight: 800, color: t.textMuted, textTransform: 'uppercase', marginBottom: '8px', display: 'block' })
const InputStyle = (t) => ({ width: '100%', padding: '12px 16px', borderRadius: '10px', border: `1px solid ${t.border}`, background: '#fcfcfd', fontSize: '14px', outline: 'none', fontFamily: 'inherit', resize: 'vertical' })
const PrimaryButtonStyle = (t, small=false) => ({ width: small ? 'auto' : '100%', padding: '12px 24px', borderRadius: '10px', background: t.primary, color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: '14px' })
const SecondaryButtonStyle = (t) => ({ padding: '10px 20px', borderRadius: '10px', background: 'white', border: `1px solid ${t.border}`, color: t.text, fontWeight: 600, cursor: 'pointer', fontSize: '13px' })
