import { useState, useRef, useEffect } from 'react'
import { candidates, jobs, pipeline, hiringTrend, recentActivity, voiceInterviews } from '../data/mockData'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts'

const statusColors = {
  Screening: { badge:'badge-amber', dot:'var(--amber)' },
  Assessment: { badge:'badge-violet', dot:'var(--violet)' },
  Interview: { badge:'badge-accent', dot:'var(--accent)' },
  Offer: { badge:'badge-emerald', dot:'var(--emerald)' },
  Hired: { badge:'badge-cyan', dot:'var(--cyan)' },
}

const metrics = [
  { label:'Total Applicants', value:'920', change:'+18%', up:true, color:'var(--accent)', icon:'👥', bg:'rgba(99,102,241,0.12)' },
  { label:'Avg. Match Score', value:'87%', change:'+4%', up:true, color:'var(--emerald)', icon:'🎯', bg:'rgba(16,185,129,0.12)' },
  { label:'Time to Hire', value:'11 days', change:'-3d', up:true, color:'var(--violet)', icon:'⚡', bg:'rgba(139,92,246,0.12)' },
  { label:'Offers Extended', value:'31', change:'+8', up:true, color:'var(--amber)', icon:'📋', bg:'rgba(245,158,11,0.12)' },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'var(--bg-secondary)', border:'1px solid var(--border)', borderRadius:10, padding:'10px 14px', fontSize:13 }}>
      <div style={{ color:'var(--text-muted)', marginBottom:6 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color:p.color, fontWeight:600 }}>{p.name}: {p.value}</div>
      ))}
    </div>
  )
}

function RecruiterSettings() {
  const [profile, setProfile] = useState({
    name: 'Sarah Chen',
    role: 'Principal Talent Acquisition',
    company: 'TRIVEDA Enterprise',
    email: 'sarah.c@TRIVEDA.ai',
    location: 'San Francisco, CA',
    bio: 'Building the future of AI-driven recruitment. Focused on scaling engineering teams with top-tier technical talent.'
  })
  const [photo, setPhoto] = useState(null)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef()

  const handleSave = () => {
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      alert('Recruiter profile updated!')
    }, 1200)
  }

  return (
    <div style={{ display:'grid', gridTemplateColumns:'300px 1fr', gap:32 }}>
      <div className="card" style={{ padding:32, textAlign:'center', height:'fit-content' }}>
        <div 
          onClick={() => fileRef.current.click()}
          style={{ 
            width:140, height:140, borderRadius:20, margin:'0 auto 24px', 
            background: photo ? `url(${photo}) center/cover` : 'linear-gradient(135deg, var(--accent), var(--violet))',
            color:'white', display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:40, fontWeight:900, cursor:'pointer', border:'4px solid var(--bg-card)',
            boxShadow:'0 12px 32px rgba(99,102,241,0.2)', position:'relative', overflow:'hidden'
          }}
        >
          {!photo && 'SC'}
          <div style={{ 
            position:'absolute', bottom:0, left:0, right:0, background:'rgba(0,0,0,0.6)', 
            padding:'6px 0', fontSize:10, fontWeight:800, textTransform:'uppercase', letterSpacing:1 
          }}>Update Photo</div>
        </div>
        <input ref={fileRef} type="file" hidden onChange={e => {
          const file = e.target.files[0]
          if (file) setPhoto(URL.createObjectURL(file))
        }} />
        <h3 style={{ fontSize:20, fontWeight:900, color:'var(--text-primary)' }}>{profile.name}</h3>
        <p style={{ fontSize:13, color:'var(--accent)', fontWeight:700, marginTop:4 }}>{profile.role}</p>
        <div style={{ marginTop:32, display:'flex', flexDirection:'column', gap:10 }}>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:13 }}>
            <span style={{ color:'var(--text-muted)' }}>Company</span>
            <span style={{ fontWeight:700 }}>{profile.company}</span>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:13 }}>
            <span style={{ color:'var(--text-muted)' }}>Region</span>
            <span style={{ fontWeight:700 }}>{profile.location}</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding:40 }}>
        <div style={{ marginBottom:32 }}>
          <h3 style={{ fontSize:22, fontWeight:900, marginBottom:8 }}>Recruiter Settings</h3>
          <p style={{ fontSize:14, color:'var(--text-muted)' }}>Manage your professional identity and company affiliation.</p>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24, marginBottom:32 }}>
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:800, color:'var(--text-muted)', marginBottom:10, textTransform:'uppercase', letterSpacing:0.5 }}>Full Name</label>
            <input className="input" value={profile.name} onChange={e=>setProfile({...profile, name:e.target.value})} />
          </div>
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:800, color:'var(--text-muted)', marginBottom:10, textTransform:'uppercase', letterSpacing:0.5 }}>Corporate Email</label>
            <input className="input" value={profile.email} onChange={e=>setProfile({...profile, email:e.target.value})} />
          </div>
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:800, color:'var(--text-muted)', marginBottom:10, textTransform:'uppercase', letterSpacing:0.5 }}>Role / Title</label>
            <input className="input" value={profile.role} onChange={e=>setProfile({...profile, role:e.target.value})} />
          </div>
          <div>
            <label style={{ display:'block', fontSize:12, fontWeight:800, color:'var(--text-muted)', marginBottom:10, textTransform:'uppercase', letterSpacing:0.5 }}>Company Name</label>
            <input className="input" value={profile.company} onChange={e=>setProfile({...profile, company:e.target.value})} />
          </div>
        </div>

        <div style={{ marginBottom:40 }}>
          <label style={{ display:'block', fontSize:12, fontWeight:800, color:'var(--text-muted)', marginBottom:10, textTransform:'uppercase', letterSpacing:0.5 }}>professional Bio</label>
          <textarea 
            className="input" 
            style={{ minHeight:120, paddingTop:16, resize:'vertical', lineHeight:1.6 }} 
            value={profile.bio} 
            onChange={e=>setProfile({...profile, bio:e.target.value})} 
          />
        </div>

        <div style={{ display:'flex', gap:16, justifyContent:'flex-end', borderTop:'1px solid var(--border)', paddingTop:32 }}>
          <button className="btn btn-secondary">Discard Changes</button>
          <button className="btn btn-primary" style={{ padding:'12px 32px' }} onClick={handleSave} disabled={saving}>
            {saving ? 'Syncing...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  )
}

const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ margin:0 }}>{title}</h3>
          <button onClick={onClose} style={{ background:'none', fontSize:24, color:'var(--text-400)' }}>&times;</button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

const Toast = ({ message, type = 'info', onHide }) => {
  useEffect(() => {
    const timer = setTimeout(onHide, 3000)
    return () => clearTimeout(timer)
  }, [onHide])

  return (
    <div className="toast">
      <div className="toast-icon">{type === 'success' ? '✓' : 'ℹ'}</div>
      <div>{message}</div>
    </div>
  )
}

export default function RecruiterDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [searchQ, setSearchQ] = useState('')
  const [toasts, setToasts] = useState([])
  const [modal, setModal] = useState({ open: false, title: '', content: null })

  const addToast = (msg, type = 'info') => {
    const id = Date.now()
    setToasts([...toasts, { id, msg, type }])
  }

  const removeToast = (id) => {
    setToasts(toasts.filter(t => t.id !== id))
  }

  const showTranscript = (interview) => {
    setModal({
      open: true,
      title: `Interview Transcript: ${interview.candidate}`,
      content: (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ background:'var(--bg-tertiary)', padding:16, borderRadius:8, fontSize:13 }}>
            <p style={{ fontWeight:700, marginBottom:8 }}>Recruiter: Sarah Jenkins</p>
            <p>Hi {interview.candidate.split(' ')[0]}, can you explain how you handle state management in large-scale React apps?</p>
          </div>
          <div style={{ background:'var(--bg-secondary)', padding:16, borderRadius:8, fontSize:13, borderLeft:'3px solid var(--accent)' }}>
            <p style={{ fontWeight:700, marginBottom:8 }}>Candidate: {interview.candidate}</p>
            <p>I typically use a combination of Context API for global state and specialized hooks for local state. For complex data flows, I prefer Redux Toolkit or Zustand depending on the project scope...</p>
          </div>
          <div className="badge badge-success" style={{ alignSelf:'flex-start' }}>AI Sentiment: Highly Positive (92%)</div>
        </div>
      )
    })
  }

  const filtered = candidates.filter(c =>
    c.name.toLowerCase().includes(searchQ.toLowerCase()) ||
    c.role.toLowerCase().includes(searchQ.toLowerCase())
  )

  return (
    <div className="fade-up recruiter-theme">
      {/* Tabs */}
      <div style={{ display:'flex', gap:4, marginBottom:24, background:'var(--bg-card)', borderRadius:10, padding:4, border:'1px solid var(--border)', width:'fit-content' }}>
        {['overview','pipeline','candidates','voice','settings'].map(t => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            style={{
              padding:'7px 18px', borderRadius:7,
              background: activeTab===t ? 'var(--accent)' : 'transparent',
              color: activeTab===t ? '#fff' : 'var(--text-secondary)',
              fontWeight:600, fontSize:13, cursor:'pointer', border:'none',
              textTransform:'capitalize', transition:'all 0.2s'
            }}
          >{t === 'voice' ? '🎙️ Voice AI' : t.charAt(0).toUpperCase()+t.slice(1)}</button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
          {/* Metrics */}
          <div className="metric-grid" style={{ marginBottom:24 }}>
            {metrics.map(m => (
              <div key={m.label} className="metric-card" style={{ '--accent-color':m.color }}>
                <div className="metric-icon" style={{ background:m.bg }}>
                  <span style={{ fontSize:20 }}>{m.icon}</span>
                </div>
                <div className="metric-label">{m.label}</div>
                <div className="metric-value" style={{ color:m.color }}>{m.value}</div>
                <div className="metric-change" style={{ color: m.up ? 'var(--emerald)' : 'var(--rose)' }}>
                  <span>{m.up ? '▲' : '▼'}</span> {m.change} vs last month
                </div>
              </div>
            ))}
          </div>

          {/* Charts row */}
          <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:16, marginBottom:24 }}>
            {/* Hiring trend chart */}
            <div className="card" style={{ padding:20 }}>
              <div className="section-header">
                <div>
                  <div className="section-title">Hiring Trend</div>
                  <div className="section-subtitle">Applications & hires over 7 months</div>
                </div>
                <span className="badge badge-emerald">↑ 18% MoM</span>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={hiringTrend}>
                  <defs>
                    <linearGradient id="colorApp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorHired" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize:12, color:'#94a3b8' }} />
                  <Area type="monotone" dataKey="applications" stroke="#6366f1" strokeWidth={2} fill="url(#colorApp)" name="Applications" />
                  <Area type="monotone" dataKey="hired" stroke="#10b981" strokeWidth={2} fill="url(#colorHired)" name="Hired" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Recent activity */}
            <div className="card" style={{ padding:20, overflow:'hidden' }}>
              <div className="section-header">
                <div className="section-title">Live Activity</div>
                <span style={{ width:8, height:8, borderRadius:'50%', background:'var(--emerald)', display:'inline-block', boxShadow:'0 0 8px var(--emerald)', animation:'pulse-dot 2s infinite' }} />
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:12, overflowY:'auto', maxHeight:200 }}>
                {recentActivity.map(a => (
                  <div key={a.id} style={{ display:'flex', gap:10, alignItems:'flex-start' }}>
                    <span style={{ fontSize:18, flexShrink:0, marginTop:1 }}>{a.icon}</span>
                    <div>
                      <div style={{ fontSize:12.5, color:'var(--text-secondary)', lineHeight:1.5 }}>{a.text}</div>
                      <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>{a.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top candidates table */}
          <div className="card" style={{ padding:20 }}>
            <div className="section-header">
              <div>
                <div className="section-title">Top AI-Ranked Candidates</div>
                <div className="section-subtitle">Sorted by Sentence-BERT match score</div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => addToast('Candidates data exported to CSV', 'success')}>Export CSV</button>
            </div>
            <div style={{ overflowX:'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Role Applied</th>
                    <th>AI Score</th>
                    <th>Status</th>
                    <th>Skills</th>
                    <th>Applied</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map(c => (
                    <tr key={c.id} style={{ cursor:'pointer' }}>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                          <div className="avatar avatar-sm" style={{ background:`${c.color}22`, color:c.color, border:`1px solid ${c.color}44` }}>{c.avatar}</div>
                          <div>
                            <div style={{ fontWeight:600, fontSize:13.5 }}>{c.name}</div>
                            <div style={{ fontSize:12, color:'var(--text-muted)' }}>{c.location}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize:13, color:'var(--text-secondary)' }}>{c.role}</td>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div style={{ flex:1, height:6, background:'var(--bg-card-hover)', borderRadius:3, overflow:'hidden', width:60 }}>
                            <div style={{ height:'100%', width:`${c.score}%`, background: c.score >= 90 ? 'var(--emerald)' : c.score >= 80 ? 'var(--accent)' : 'var(--amber)', borderRadius:3 }} />
                          </div>
                          <span style={{ fontWeight:700, fontSize:13, color: c.score>=90?'var(--emerald)':c.score>=80?'var(--accent)':'var(--amber)' }}>{c.score}%</span>
                        </div>
                      </td>
                      <td><span className={`badge ${statusColors[c.status]?.badge || 'badge-accent'}`}>{c.status}</span></td>
                      <td>
                        <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
                          {c.skills.slice(0,2).map(s => <span key={s} className="badge badge-violet" style={{ fontSize:10 }}>{s}</span>)}
                        </div>
                      </td>
                      <td style={{ fontSize:12, color:'var(--text-muted)' }}>{c.applied}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'pipeline' && (
        <div>
          <div className="section-header" style={{ marginBottom:20 }}>
            <div>
              <div className="section-title">ATS Pipeline</div>
              <div className="section-subtitle">Drag-and-drop Kanban — event-driven via Kafka</div>
            </div>
            <button className="btn btn-primary btn-sm">+ Add Candidate</button>
          </div>
          <div className="kanban-board">
            {Object.entries(pipeline).map(([stage, items]) => (
              <div key={stage} className="kanban-col">
                <div className="kanban-col-header">
                  <span className="kanban-col-title">{stage}</span>
                  <span className="kanban-count">{items.length}</span>
                </div>
                {items.map(c => (
                  <div key={c.id + stage} className="kanban-card">
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                      <div className="avatar avatar-sm" style={{ background:`${c.color}22`, color:c.color }}>{c.avatar}</div>
                      <div>
                        <div style={{ fontSize:13, fontWeight:600 }}>{c.name}</div>
                        <div style={{ fontSize:11, color:'var(--text-muted)' }}>{c.role}</div>
                      </div>
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <div style={{ display:'flex', gap:4 }}>
                        {c.skills.slice(0,1).map(s => <span key={s} className="badge badge-violet" style={{ fontSize:10 }}>{s}</span>)}
                      </div>
                      <span style={{ fontSize:12, fontWeight:700, color:'var(--emerald)' }}>{c.score}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'candidates' && (
        <div>
          <div style={{ display:'flex', gap:12, marginBottom:20, alignItems:'center' }}>
            <input
              className="input"
              placeholder="🔍  Search candidates by name or role..."
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
              style={{ maxWidth:360 }}
            />
            <span style={{ fontSize:13, color:'var(--text-muted)' }}>{filtered.length} results</span>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:14 }}>
            {filtered.map(c => (
              <div key={c.id} className="card" style={{ padding:18, cursor:'pointer' }}>
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
                  <div className="avatar avatar-md" style={{ background:`${c.color}22`, color:c.color, border:`1px solid ${c.color}44`, fontSize:16 }}>{c.avatar}</div>
                  <div>
                    <div style={{ fontWeight:700 }}>{c.name}</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)' }}>{c.role}</div>
                  </div>
                  <span className={`badge ${statusColors[c.status]?.badge || 'badge-accent'}`} style={{ marginLeft:'auto' }}>{c.status}</span>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                  <span style={{ fontSize:12, color:'var(--text-muted)' }}>📍 {c.location}</span>
                  <span style={{ fontSize:12, color:'var(--text-muted)' }}>💼 {c.exp}</span>
                </div>
                <div style={{ marginBottom:10 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontSize:12, color:'var(--text-muted)' }}>AI Match Score</span>
                    <span style={{ fontSize:13, fontWeight:700, color: c.score>=90?'var(--emerald)':c.score>=80?'var(--accent)':'var(--amber)' }}>{c.score}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width:`${c.score}%`, background: c.score>=90?'var(--emerald)':c.score>=80?'var(--accent)':'var(--amber)' }} />
                  </div>
                </div>
                <div style={{ display:'flex', gap:5, flexWrap:'wrap' }}>
                  {c.skills.map(s => <span key={s} className="badge badge-violet" style={{ fontSize:10 }}>{s}</span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'voice' && (
        <div>
          <div className="section-header" style={{ marginBottom:20 }}>
            <div>
              <div className="section-title">Voice Hiring Agent</div>
              <div className="section-subtitle">Autonomous interviews — Whisper + GPT-4 + Edge TTS</div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => addToast('AI Interview Agent initializing...', 'info')}>🎙️ Start New Interview</button>
          </div>

          {/* Voice orb */}
          <div className="card" style={{ padding:32, marginBottom:20, textAlign:'center' }}>
            <div className="voice-orb" style={{ marginBottom:20 }}>
              <span style={{ fontSize:40 }}>🎙️</span>
            </div>
            <h3 style={{ fontSize:18, fontWeight:700, marginBottom:8 }}>AI Voice Agent Ready</h3>
            <p style={{ color:'var(--text-muted)', fontSize:13, marginBottom:20 }}>Click to initiate an autonomous phone interview. The agent will conduct, transcribe, and score the session.</p>
            <div style={{ display:'flex', gap:8, justifyContent:'center' }}>
              <button className="btn btn-primary" onClick={() => addToast('Call initiated to candidate...', 'success')}>📞 Call Candidate</button>
              <button className="btn btn-secondary" onClick={() => addToast('Fetching latest transcripts...', 'info')}>📝 Review Transcripts</button>
            </div>
          </div>

          {/* Voice interviews table */}
          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:16 }}>Recent Voice Interviews</div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Role</th>
                  <th>Duration</th>
                  <th>AI Score</th>
                  <th>Sentiment</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {voiceInterviews.map(v => (
                  <tr key={v.id}>
                    <td style={{ fontWeight:600 }}>{v.candidate}</td>
                    <td style={{ fontSize:13, color:'var(--text-secondary)' }}>{v.role}</td>
                    <td style={{ fontSize:13 }}>{v.duration}</td>
                    <td>
                      <span style={{ fontWeight:700, color: v.score>=90?'var(--emerald)':v.score>=80?'var(--accent)':'var(--amber)' }}>{v.score}/100</span>
                    </td>
                    <td>
                      <span className={`badge ${v.sentiment==='Positive'?'badge-emerald':'badge-amber'}`}>{v.sentiment}</span>
                    </td>
                    <td style={{ fontSize:12, color:'var(--text-muted)' }}>{v.date}</td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => showTranscript(v)}>View Transcript</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'settings' && <RecruiterSettings />}

      {/* Global Overlays */}
      <div className="toast-container">
        {toasts.map(t => (
          <Toast key={t.id} message={t.msg} type={t.type} onHide={() => removeToast(t.id)} />
        ))}
      </div>

      <Modal 
        isOpen={modal.open} 
        onClose={() => setModal({ ...modal, open: false })} 
        title={modal.title}
      >
        {modal.content}
      </Modal>
    </div>
  )
}
