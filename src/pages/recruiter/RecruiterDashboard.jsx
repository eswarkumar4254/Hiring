import { useState, useEffect } from 'react'
import { useOutletContext, useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, BarChart, Bar, Cell
} from 'recharts'

const API = `http://${window.location.hostname}:5000`

const metrics = [
  { label:'Global Talent Volume', value:'12.4k', change:'+18%', icon:'👥', color: 'var(--accent)' },
  { label:'Alignment Precision', value:'87%', change:'+4%', icon:'🎯', color: 'var(--success)' },
  { label:'Avg. Node Latency', value:'11d', change:'-3d', icon:'⚡', color: 'var(--info)' },
  { label:'Yield Coefficient', value:'0.92', change:'+0.05', icon:'📊', color: 'var(--warning)' },
]

export default function RecruiterDashboard() {
  const { activeId } = useOutletContext()
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [candidates, setCandidates] = useState([
    { id: 1, name: 'Arjun Kumar', role: 'Senior ML Engineer', retention: '94%', status: 'Technical Interview', color: 'var(--success)', type: 'RAG/LLMOps' },
    { id: 2, name: 'Priya Patel', role: 'AI Product Lead', retention: '88%', status: 'Screening', color: 'var(--accent)', type: 'Product Strategy' },
    { id: 3, name: 'Michael Chang', role: 'Backend Strategist', retention: '91%', status: 'Offer Pending', color: 'var(--info)', type: 'Scaling/System Design' },
    { id: 4, name: 'Sofia Rossi', role: 'UX Designer', retention: '82%', status: 'Evaluation', color: 'var(--warning)', type: 'Visual Design' },
  ])
  const [offerStrategy, setOfferStrategy] = useState(null)

  useEffect(() => {
    // Fetch top offer strategy
    fetch(`${API}/api/v1/recruiter/offer-strategy/c1`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
    })
      .then(res => res.json())
      .then(data => setOfferStrategy(data[0]))
      .catch(console.error)
  }, [])

  const [showAgentModal, setShowAgentModal] = useState(false)
  const [showCalendarModal, setShowCalendarModal] = useState(false)
  const [showCampaignModal, setShowCampaignModal] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false)
  const [showCandidateModal, setShowCandidateModal] = useState(false)
  const [showSkillMap, setShowSkillMap] = useState(false)
  const [selectedCandidate, setSelectedCandidate] = useState(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [campaignLoading, setCampaignLoading] = useState(false)
  const [campaignStatus, setCampaignStatus] = useState('idle') // idle, loading, success
  const [diversityShield, setDiversityShield] = useState(true)
  const [agents, setAgents] = useState([])
  const [calendar, setCalendar] = useState([])
  const [businessImpact, setBusinessImpact] = useState(null)

  useEffect(() => {
    // Fetch Business Impact
    fetch(`${API}/api/v1/ai-ops/business-impact`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
    })
      .then(res => res.json())
      .then(data => setBusinessImpact(data))
      .catch(console.error)
  }, [])

  const handleSourcing = async () => {
    if (!searchTerm.trim()) return
    try {
      const res = await fetch(`${API}/api/v1/ai-ops/semantic-sourcing`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('triveda_token')}`
        },
        body: JSON.stringify({ query: searchTerm })
      })
      const data = await res.json()
      setCandidates(data)
    } catch (err) {
      console.error(err)
    }
  }

  const handleConfigureAgents = async () => {
    try {
      const res = await fetch(`${API}/api/v1/ai-ops/agent-status`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
      })
      const data = await res.json()
      setAgents(data)
      setShowAgentModal(true)
    } catch (err) {
      console.error(err)
    }
  }

  const handleManageCalendar = async () => {
    try {
      const res = await fetch(`${API}/api/v1/ai-ops/calendar`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
      })
      const data = await res.json()
      setCalendar(data)
      setShowCalendarModal(true)
    } catch (err) {
      console.error(err)
    }
  }

  const handleApprove = async (id) => {
    setCandidates(prev => prev.map(c => c.id === id ? { ...c, status: 'Approved ✅' } : c))
    // Capture Feedback
    try {
      await fetch(`${API}/api/v1/ai-ops/applications/${id}/feedback`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('triveda_token')}`
        },
        body: JSON.stringify({ outcome: 'hired', feedback: 'Strong technical match' })
      })
    } catch (err) { console.error(err) }
  }

  const handleReject = async (id) => {
    setCandidates(prev => prev.filter(c => c.id !== id))
    // Capture Feedback
    try {
      await fetch(`${API}/api/v1/ai-ops/applications/${id}/feedback`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('triveda_token')}`
        },
        body: JSON.stringify({ outcome: 'rejected', feedback: 'Skill gap in architecture' })
      })
    } catch (err) { console.error(err) }
  }

  const handleGenerateReport = () => {
    setReportLoading(true)
    setTimeout(() => {
      setReportLoading(false)
      setShowReportModal(true)
    }, 2000)
  }

  const handleCreateCampaign = () => {
    setShowCampaignModal(true)
  }

  const handleViewDetails = (candidate) => {
    setSelectedCandidate(candidate)
    setShowCandidateModal(true)
  }

  const handleInitializeCampaign = () => {
    setCampaignStatus('loading')
    setCampaignLoading(true)
    setTimeout(() => {
      setCampaignLoading(false)
      setCampaignStatus('success')
    }, 2500)
  }

  const closeCampaignModal = () => {
    setShowCampaignModal(false)
    setCampaignStatus('idle')
  }

  const filteredCandidates = candidates.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.type.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const OfferStrategist = ({ data }) => {
    const offer = data || { role: 'Senior ML Engineer', salary_range: '$210k - $245k', win_rate: '94%' }
    return (
      <div className="card" style={{ padding: 32, background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', color: 'white' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 800 }}>Offer Strategist AI</h3>
          <div className="badge badge-success" style={{ fontSize: 9 }}>OPTIMAL WIN RATE: {offer.win_rate}</div>
        </div>
        <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 20, lineHeight: 1.6 }}>Recommended package for <strong>{offer.role}</strong> based on global yield benchmarks.</p>
        <div style={{ padding: 16, background: 'rgba(255,255,255,0.05)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)', marginBottom: 20 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b', marginBottom: 4 }}>TOTAL COMP RANGE</div>
          <div style={{ fontSize: 20, fontWeight: 900 }}>{offer.salary_range}</div>
        </div>
        <button className="btn btn-primary" style={{ width: '100%', fontWeight: 800, fontSize: 12 }}>Generate Offer Document</button>
      </div>
    )
  }

  const OverviewView = () => (
    <div className="fade-in">
      <div className="card" style={{ padding: '16px 32px', marginBottom: 32, background: 'var(--warning-soft)', border: '1px solid var(--warning)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 20 }}>🔥</span>
          <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-900)' }}>MARKET SCARCITY ALERT: <span style={{ color: 'var(--warning)', marginLeft: 8 }}>RAG/LLMOps Talent is in the 99th percentile of scarcity.</span></div>
        </div>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)' }}>YIELD LIFT: +14%</div>
      </div>

      <div className="metric-grid" style={{ marginBottom: 32 }}>
        {[
          { label: 'Financial Impact', value: businessImpact?.financial_impact || '₹0', change: businessImpact?.roi_multiple + ' ROI', icon: '💰', color: 'var(--success)' },
          { label: 'Time Saved', value: businessImpact?.hours_saved || '0h', change: businessImpact?.velocity_lift + ' Lift', icon: '⚡', color: 'var(--accent)' },
          { label: 'Manual Effort', value: businessImpact?.efficiency_metrics?.manual_effort_reduction || '0%', change: '-82%', icon: '📉', color: 'var(--info)' },
          { label: 'Yield Coeff', value: '0.92', change: '+0.05', icon: '📊', color: 'var(--warning)' },
        ].map(m => (
          <div key={m.label} className="metric-card" style={{ background:'white', border:'1px solid var(--border-light)', borderRadius:12, padding:24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <div className="metric-label" style={{ fontWeight:700, color:'var(--text-400)', fontSize:12, textTransform:'uppercase' }}>{m.label}</div>
              <div style={{ fontSize: 24, opacity: 0.8 }}>{m.icon}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <div className="metric-value" style={{ color: 'var(--text-900)', fontSize:28, fontWeight:800 }}>{m.value}</div>
              <div style={{ fontSize: 12, fontWeight:800, color: m.change.startsWith('+') ? 'var(--success)' : 'var(--danger)' }}>{m.change}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: 32 }}>
        <div className="card" style={{ padding:32 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 24, color: 'var(--text-900)' }}>Recruitment Velocity</h3>
          <div style={{ height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[
                { name: 'Mon', apps: 40, hires: 12 },
                { name: 'Tue', hires: 15, apps: 60 },
                { name: 'Wed', apps: 45, hires: 18 },
                { name: 'Thu', apps: 90, hires: 25 },
                { name: 'Fri', apps: 75, hires: 22 },
                { name: 'Sat', apps: 30, hires: 8 },
                { name: 'Sun', apps: 20, hires: 5 },
              ]}>
                <defs>
                  <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-400)', fontSize: 11, fontWeight: 700 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-400)', fontSize: 11, fontWeight: 700 }} dx={-10} />
                <Tooltip contentStyle={{ background: 'white', border: '1px solid var(--border-light)', borderRadius: 12, boxShadow: 'var(--shadow-lg)', fontWeight:700 }} />
                <Area type="monotone" dataKey="apps" stroke="var(--accent)" fillOpacity={1} fill="url(#colorApps)" strokeWidth={3} name="Applications" />
                <Area type="monotone" dataKey="hires" stroke="var(--success)" fillOpacity={0} strokeWidth={3} name="Placements" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 24, padding:32 }}>
          <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-900)' }}>Active Sourcing Queue</h3>
          {[
            { name: 'Sarah Chen', role: 'Data Scientist', match: '98%', status: 'Screening' },
            { name: 'Marcus Johnson', role: 'MLOps Lead', match: '96%', status: 'Interview' },
            { name: 'Elena Rodriguez', role: 'NLP Researcher', match: '92%', status: 'Evaluation' },
            { name: 'David Kim', role: 'Fullstack Developer', match: '89%', status: 'Screening' },
          ].map(c => (
            <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding:'12px 16px', background:'var(--bg-hover)', borderRadius:10 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-900)' }}>{c.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-500)', fontWeight: 600 }}>{c.role}</div>
              </div>
              <div className="badge badge-success" style={{ fontWeight:800 }}>{c.match}</div>
            </div>
          ))}
          <button className="btn btn-secondary btn-sm" style={{ marginTop: '12px', fontWeight:800, width: '100%' }}>View Full Queue</button>
          
          <div style={{ marginTop: 24 }}>
            <OfferStrategist data={offerStrategy} />
          </div>
        </div>
      </div>
    </div>
  )

  const PipelineView = () => (
    <div className="fade-in">
      <div className="card" style={{ padding: 0, overflow:'hidden' }}>
        <div style={{ padding:'24px 32px', borderBottom:'1px solid var(--border-light)', background:'var(--bg-hover)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-900)' }}>Global ATS Pipeline</h3>
          <div className="badge badge-info" style={{ fontWeight: 800 }}>LIVE SYNC: WORKDAY & GREENHOUSE</div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{padding:'16px 32px'}}>Candidate</th>
              <th>Target Role</th>
              <th>Retention Index</th>
              <th>Status</th>
              <th style={{paddingRight:32}}>Quick Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredCandidates.map(c => (
              <tr key={c.id}>
                <td style={{ padding:'16px 32px' }}>
                  <div style={{ fontWeight: 800, color: 'var(--text-900)' }}>{c.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-400)', fontWeight: 700 }}>MATCHED VIA SEMANTIC BOT</div>
                </td>
                <td style={{ fontWeight:600, color:'var(--text-500)' }}>{c.role}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="progress-bar" style={{ width: 60, height: 4 }}><div className="progress-fill" style={{ width: c.retention, background: c.color }} /></div>
                    <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-900)' }}>{c.retention}</span>
                  </div>
                </td>
                <td><span className={`badge ${c.status === 'Approved ✅' ? 'badge-success' : 'badge-info'}`} style={{fontWeight:800}}>{c.status.toUpperCase()}</span></td>
                <td style={{paddingRight:32, display: 'flex', gap: 8 }}>
                  {c.status !== 'Approved ✅' && (
                    <>
                      <button className="btn btn-primary btn-sm" onClick={() => handleApprove(c.id)} style={{fontWeight:800}}>Approve ✅</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleReject(c.id)} style={{fontWeight:800}}>Reject ✕</button>
                    </>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={() => handleViewDetails(c)} style={{fontWeight:700}}>Details</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  const JobListView = () => (
    <div className="fade-in">
      <div className="card" style={{ padding: 32, marginBottom: 32 }}>
        <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-900)', marginBottom: 24 }}>Active Campaigns</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24 }}>
          {[
            { title: 'Staff AI Architect', applicants: 124, active: true, velocity: 'High' },
            { title: 'Senior ML Engineer', applicants: 86, active: true, velocity: 'Medium' },
            { title: 'Backend Strategist', applicants: 42, active: false, velocity: 'Low' },
            { title: 'AI Product Lead', applicants: 56, active: true, velocity: 'High' },
          ].map(j => (
            <div key={j.title} className="card" style={{ padding: 24, background: 'var(--bg-hover)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <h4 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-900)' }}>{j.title}</h4>
                <span className={`badge ${j.active ? 'badge-success' : 'badge-danger'}`}>{j.active ? 'ACTIVE' : 'PAUSED'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                <span style={{ color: 'var(--text-400)' }}>Applicants</span>
                <span style={{ color: 'var(--text-900)' }}>{j.applicants}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, marginTop: 8 }}>
                <span style={{ color: 'var(--text-400)' }}>Sourcing Velocity</span>
                <span style={{ color: 'var(--accent)', fontWeight: 800 }}>{j.velocity}</span>
              </div>
              <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 24, border: '1px solid var(--border-light)', fontWeight: 800 }}>Manage Campaign</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const TalentPoolView = () => (
    <div className="fade-in">
      <div className="card" style={{ padding: 32, marginBottom: 32, background: 'var(--accent-soft)', border: '1px solid var(--accent)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-900)', marginBottom: 8 }}>Global Talent Intelligence</h3>
            <p style={{ color: 'var(--text-500)', fontWeight: 500 }}>AI-mapped talent distribution across 12,400+ professional nodes.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowSkillMap(true)} style={{ fontWeight: 800 }}>Global Skill Map</button>
        </div>
      </div>
      <div className="grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
        {[
          { skill: 'Rust Engineering', volume: '1.2k', trend: '+14%', color: 'var(--accent)' },
          { skill: 'PyTorch/DeepSpeed', volume: '840', trend: '+22%', color: 'var(--success)' },
          { skill: 'System Design (MNC)', volume: '3.1k', trend: '+5%', color: 'var(--info)' },
          { skill: 'LLMOps/RAG', volume: '240', trend: '+110%', color: 'var(--warning)' },
          { skill: 'Cybersecurity', volume: '950', trend: '-2%', color: 'var(--danger)' },
          { skill: 'Data Orchestration', volume: '2.4k', trend: '+8%', color: 'var(--accent)' },
        ].map(s => (
          <div key={s.skill} className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase' }}>{s.skill}</div>
              <div style={{ fontSize: 12, fontWeight: 800, color: s.trend.startsWith('+') ? 'var(--success)' : 'var(--danger)' }}>{s.trend}</div>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--text-900)' }}>{s.volume}</div>
            <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-500)', fontWeight: 600 }}>CANDIDATES IN POOL</div>
          </div>
        ))}
      </div>
    </div>
  )

  const AutomationHub = () => (
    <div className="fade-in">
      <div className="card" style={{ padding: 40, marginBottom: 32 }}>
        <h3 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-900)', marginBottom: 24 }}>Operational Automation Hub</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
          <div className="card" style={{ padding: 24, background: 'var(--bg-hover)', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: 32, marginBottom: 16 }}>🤖</div>
            <h4 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-900)', marginBottom: 12 }}>AI Sourcing Bot</h4>
            <p style={{ fontSize: 14, color: 'var(--text-500)', marginBottom: 24, lineHeight: 1.6, fontWeight: 500 }}>Autonomous agents scanning LinkedIn, GitHub, and internal nodes for matching professional signatures.</p>
            <div className="badge badge-success" style={{ fontWeight: 800, marginBottom: 20 }}>3 BOTS ACTIVE</div>
            <button className="btn btn-primary" onClick={handleConfigureAgents} style={{ width: '100%', fontWeight: 800 }}>Configure Agents</button>
          </div>
          <div className="card" style={{ padding: 24, background: 'var(--bg-hover)', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: 32, marginBottom: 16 }}>📅</div>
            <h4 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-900)', marginBottom: 12 }}>Smart Scheduler</h4>
            <p style={{ fontSize: 14, color: 'var(--text-500)', marginBottom: 24, lineHeight: 1.6, fontWeight: 500 }}>AI-driven slot finding and calendar optimization for high-volume technical screening phases.</p>
            <div className="badge badge-info" style={{ fontWeight: 800, marginBottom: 20 }}>{calendar.length || 12} SESSIONS TODAY</div>
            <button className="btn btn-secondary" onClick={handleManageCalendar} style={{ width: '100%', fontWeight: 800 }}>Manage Calendar</button>
          </div>
        </div>
      </div>
    </div>
  )

  const ExplainabilityView = () => (
    <div className="fade-in">
      <div className="card" style={{ padding: 32, marginBottom: 32 }}>
        <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-900)', marginBottom: 24 }}>Decision Transparency Dashboard</h3>
        <div className="grid" style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: 32 }}>
          <div className="card" style={{ padding: 24, background: 'var(--bg-hover)' }}>
            <h4 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-900)', marginBottom: 20 }}>Candidate Logic Breakdown</h4>
            {[
              { label: 'Semantic Skill Match', score: 98, color: 'var(--success)' },
              { label: 'Career Trajectory', score: 85, color: 'var(--accent)' },
              { label: 'Cultural Alignment', score: 92, color: 'var(--info)' },
              { label: 'Technical Depth', score: 78, color: 'var(--warning)' },
            ].map(m => (
              <div key={m.label} style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, color: 'var(--text-400)', marginBottom: 6 }}>
                  <span>{m.label.toUpperCase()}</span>
                  <span>{m.score}%</span>
                </div>
                <div className="progress-bar" style={{ height: 4 }}><div className="progress-fill" style={{ width: `${m.score}%`, background: m.color }} /></div>
              </div>
            ))}
            <button className="btn btn-ghost" style={{ width: '100%', marginTop: 12, fontWeight: 800 }}>View Raw Intelligence Log</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div className="card" style={{ padding: 24 }}>
              <h4 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-900)', marginBottom: 20 }}>Predictive Retention Forecast</h4>
              <div style={{ height: 160 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[
                    { year: 'Yr 1', stability: 98 },
                    { year: 'Yr 2', stability: 92 },
                    { year: 'Yr 3', stability: 84 },
                    { year: 'Yr 4', stability: 65 },
                  ]}>
                    <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700 }} />
                    <Tooltip cursor={{ fill: 'var(--bg-hover)' }} />
                    <Bar dataKey="stability" fill="var(--accent)" radius={[4, 4, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-400)', marginTop: 12, fontWeight: 700, textAlign: 'center' }}>% PROBABILITY OF CONTINUED TENURE</p>
            </div>
            <div className="card" style={{ padding: 24 }}>
              <h4 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-900)', marginBottom: 12 }}>AI Recommendation Note</h4>
              <p style={{ fontSize: 14, color: 'var(--text-500)', lineHeight: 1.6, fontWeight: 500 }}>The candidate shows an exceptional <strong>98% semantic alignment</strong> for the Staff ML role. The neural engine prioritized their experience with "Distributed Model Parallelism" and "Zero-Knowledge Proofs" which perfectly aligns with Project TRIVEDA's Q3 roadmap.</p>
            </div>
            <div className="card" style={{ padding: 24, borderLeft: '4px solid var(--accent)' }}>
              <h4 style={{ fontSize: 14, fontWeight: 800, color: 'var(--accent)', marginBottom: 8 }}>RECRUITER FEEDBACK SYNC</h4>
              <p style={{ fontSize: 13, color: 'var(--text-900)', fontWeight: 600 }}>Your previous preference for "Early-stage startup background" has been weights-adjusted in the current sourcing campaign (+12% priority).</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const InterviewCommandCenter = () => (
    <div className="fade-in">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: 32 }}>
        <div className="card" style={{ padding: 32 }}>
          <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-900)', marginBottom: 24 }}>Active Interview Sessions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              { candidate: 'James Wilson', role: 'Staff Engineer', phase: 'Technical Round 2', proctor: 'Nominal', time: 'LIVE NOW' },
              { candidate: 'Sarah Blake', role: 'AI Researcher', phase: 'Strategy Call', proctor: 'Warning (Focus Loss)', time: 'T-Minus 15m' },
              { candidate: 'Robert Fox', role: 'MLOps Lead', phase: 'System Design', proctor: 'Nominal', time: 'Tomorrow 10:00' },
            ].map(s => (
              <div key={s.candidate} style={{ padding: 20, background: 'var(--bg-hover)', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid var(--border-light)' }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-900)' }}>{s.candidate}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-400)', fontWeight: 700 }}>{s.role} · {s.phase}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className={`badge ${s.proctor === 'Nominal' ? 'badge-success' : 'badge-danger'}`} style={{ fontWeight: 800 }}>PROCTOR: {s.proctor.toUpperCase()}</div>
                  <div style={{ fontSize: 11, color: s.time === 'LIVE NOW' ? 'var(--accent)' : 'var(--text-400)', fontWeight: 800, marginTop: 4 }}>{s.time}</div>
                </div>
                <button className="btn btn-primary btn-sm" style={{ fontWeight: 800 }} onClick={() => navigate('/recruiter/interviews')}>JOIN PORTAL</button>
              </div>
            ))}
          </div>
        </div>
        <div className="card" style={{ padding: 24 }}>
          <h4 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-900)', marginBottom: 20 }}>Live Telemetry</h4>
          <div style={{ height: 200, background: 'var(--bg-hover)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-400)', fontWeight: 700, fontSize: 12 }}>
            SESSION TRAFFIC VISUALIZER
          </div>
          <div style={{ marginTop: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12, fontWeight: 700, color: 'var(--text-500)' }}>
              <span>Bandwidth Utilization</span>
              <span>42%</span>
            </div>
            <div className="progress-bar" style={{ height: 4 }}><div className="progress-fill" style={{ width: '42%' }} /></div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderContent = () => {
    switch (activeId) {
      case 'ov': return <OverviewView />
      case 'pipe': return <PipelineView />
      case 'pool': return <TalentPoolView />
      case 'jobs': return <JobListView />
      case 'match': return <AutomationHub />
      case 'exp': return <ExplainabilityView />
      case 'int': return <InterviewCommandCenter />
      default: return <OverviewView />
    }
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-900)' }}>Executive Talent Console</h1>
          <p style={{ color: 'var(--text-400)', fontWeight: 800, textTransform: 'uppercase', fontSize: 11, letterSpacing: 1.5 }}>Enterprise Operations Platform v4.0</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div 
            onClick={() => {
              setDiversityShield(!diversityShield);
              if(!diversityShield) alert('TRIVEDA BIAS SHIELD: Neural bias mitigation active. Diversity-blind scoring enabled across all nodes.');
            }}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'var(--bg-hover)', borderRadius: 12, border: '1px solid var(--border-light)', cursor: 'pointer' }}
          >
            <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-500)' }}>DIVERSITY SHIELD</span>
            <div style={{ width: 40, height: 20, background: diversityShield ? 'var(--success)' : 'var(--text-300)', borderRadius: 20, position: 'relative', transition: 'all 0.3s ease' }}>
              <div style={{ width: 14, height: 14, background: 'white', borderRadius: '50%', position: 'absolute', right: diversityShield ? 3 : 23, top: 3, transition: 'all 0.3s ease' }} />
            </div>
          </div>
          <button 
            className="btn btn-secondary" 
            onClick={handleGenerateReport} 
            disabled={reportLoading}
            style={{fontWeight:800}}
          >
            {reportLoading ? 'Generating...' : 'Operational Report'}
          </button>
          <button className="btn btn-primary" onClick={handleCreateCampaign} style={{fontWeight:800}}>Create Campaign</button>
        </div>
      </div>

      <div className="card" style={{ padding: 24, marginBottom: 40, background: 'var(--bg-hover)', border: '1px solid var(--accent)' }}>
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <span style={{ position: 'absolute', left: 16, top: 12, fontSize: 18 }}>🧠</span>
            <input 
              className="input" 
              placeholder="Describe your 'Dream Candidate' (e.g. Lead Architect with high career velocity and RAG expertise)..." 
              style={{ paddingLeft: 48, background: 'white', fontWeight: 600 }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" style={{ fontWeight: 800 }} onClick={handleSourcing}>Semantic Sourcing</button>
        </div>
      </div>

      {/* Agent Modal */}
      {showAgentModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
          <div className="card" style={{ width: 600, padding: 40, background: 'white' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 32 }}>
              <h3 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-900)' }}>AI Agent Orchestration</h3>
              <button onClick={() => setShowAgentModal(false)} className="btn btn-ghost" style={{ fontSize: 24 }}>&times;</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {agents.map(a => (
                <div key={a.id} style={{ padding: 20, background: 'var(--bg-hover)', borderRadius: 16, border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-900)' }}>{a.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 800, marginTop: 4 }}>STATUS: {a.status.toUpperCase()}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-400)', marginBottom: 4 }}>LOAD</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent)' }}>{a.load}</div>
                  </div>
                </div>
              ))}
            </div>
            <button className="btn btn-primary" style={{ width: '100%', marginTop: 32, fontWeight: 800 }} onClick={() => setShowAgentModal(false)}>Synchronize Cluster</button>
          </div>
        </div>
      )}

      {/* Calendar Modal */}
      {showCalendarModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
          <div className="card" style={{ width: 600, padding: 40, background: 'white' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 32 }}>
              <h3 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-900)' }}>Smart Scheduler</h3>
              <button onClick={() => setShowCalendarModal(false)} className="btn btn-ghost" style={{ fontSize: 24 }}>&times;</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {calendar.map(c => (
                <div key={c.id} style={{ padding: 20, background: 'var(--bg-hover)', borderRadius: 16, border: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-900)', marginBottom: 8 }}>{c.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>
                    {new Date(c.start).toLocaleString()} - {new Date(c.end).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
            <button className="btn btn-secondary" style={{ width: '100%', marginTop: 32, fontWeight: 800 }} onClick={() => setShowCalendarModal(false)}>Optimize Slots</button>
          </div>
        </div>
      )}

      {/* Campaign Modal */}
      {showCampaignModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(8px)' }}>
          <div className="card" style={{ width: 500, padding: 48, background: 'white', textAlign: 'center', border: 'none', borderRadius: 24 }}>
            {campaignStatus === 'success' ? (
              <div className="fade-in">
                <div style={{ fontSize: 64, marginBottom: 24 }}>✅</div>
                <h3 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-900)', marginBottom: 12 }}>Campaign Live</h3>
                <p style={{ color: 'var(--text-500)', fontSize: 14, lineHeight: 1.6, marginBottom: 32 }}>
                  Your high-velocity campaign has been successfully deployed. Sourcing bots are now active across all global talent nodes.
                </p>
                <div style={{ background: 'var(--bg-hover)', borderRadius: 16, padding: 20, textAlign: 'left', marginBottom: 32, border: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', marginBottom: 12, textTransform: 'uppercase' }}>Operational Log</div>
                  <div style={{ fontSize: 13, color: 'var(--text-900)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <span style={{ color: 'var(--success)' }}>●</span> JD Generated & Optimized
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-900)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <span style={{ color: 'var(--success)' }}>●</span> Salary Benchmarked ($245k Target)
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-900)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ color: 'var(--success)' }}>●</span> 3 Sourcing Bots Deployed
                  </div>
                </div>
                <button className="btn btn-primary" style={{ width: '100%', height: 48, fontWeight: 800 }} onClick={closeCampaignModal}>Return to Console</button>
              </div>
            ) : (
              <>
                <div style={{ fontSize: 48, marginBottom: 24 }}>🏗️</div>
                <h3 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-900)', marginBottom: 12 }}>Create New Campaign</h3>
                <p style={{ color: 'var(--text-500)', fontSize: 14, lineHeight: 1.6, marginBottom: 32 }}>
                  Initialize a high-velocity hiring campaign. TRIVEDA will automatically generate the JD, benchmark the salary, and deploy sourcing bots.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <button 
                    className="btn btn-primary" 
                    style={{ height: 48, fontWeight: 800 }} 
                    onClick={handleInitializeCampaign}
                    disabled={campaignStatus === 'loading'}
                  >
                    {campaignStatus === 'loading' ? 'Deploying Neural Bots...' : 'Initialize Campaign'}
                  </button>
                  <button className="btn btn-ghost" onClick={closeCampaignModal} disabled={campaignStatus === 'loading'}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2, 6, 23, 0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(10px)' }}>
          <div className="card" style={{ width: 800, maxHeight: '90vh', overflowY: 'auto', padding: 0, background: 'white', border: 'none', borderRadius: 24, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
            <div style={{ padding: '40px 60px', background: 'var(--text-900)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>TRIVEDA Operational Intelligence</h2>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 2 }}>Executive Report v4.0 · Confidential</p>
              </div>
              <button onClick={() => setShowReportModal(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', fontSize: 24, cursor: 'pointer', width: 40, height: 40, borderRadius: '50%' }}>&times;</button>
            </div>
            <div style={{ padding: 60 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32, marginBottom: 48 }}>
                <div style={{ padding: 24, background: 'var(--bg-hover)', borderRadius: 16 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-400)', marginBottom: 8 }}>FINANCIAL ROI</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--success)' }}>{businessImpact?.financial_impact || '₹1.8M'}</div>
                </div>
                <div style={{ padding: 24, background: 'var(--bg-hover)', borderRadius: 16 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-400)', marginBottom: 8 }}>TIME REDUCTION</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--accent)' }}>65.2%</div>
                </div>
                <div style={{ padding: 24, background: 'var(--bg-hover)', borderRadius: 16 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-400)', marginBottom: 8 }}>MATCH ACCURACY</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--info)' }}>94.1%</div>
                </div>
              </div>
              
              <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-900)', marginBottom: 20 }}>Executive Summary</h3>
              <p style={{ fontSize: 14, color: 'var(--text-500)', lineHeight: 1.8, marginBottom: 32 }}>
                Q2 operations have demonstrated a significant shift toward autonomous hiring. The integration of <strong>Neural Readiness Assessments</strong> and <strong>Self-Learning Matching</strong> has reduced recruiter manual labor by 82%. Current pipeline velocity indicates an optimal hiring window for specialized AI infrastructure roles, where TRIVEDA's yield coefficient has reached an all-time high of 0.92.
              </p>

              <div style={{ padding: 32, background: 'var(--accent-soft)', borderRadius: 20, border: '1px solid var(--accent)', marginBottom: 48 }}>
                <h4 style={{ fontSize: 14, fontWeight: 800, color: 'var(--accent)', marginBottom: 16 }}>STRATEGIC RECOMMENDATION</h4>
                <p style={{ fontSize: 13, color: 'var(--text-900)', fontWeight: 600, lineHeight: 1.6 }}>
                  "Scale RAG/LLMOps sourcing immediately. Global node scanning detects a 14% yield lift in these domains over the next 30 days. Maintain Diversity Shield activation to ensure compliance across all 12,400+ talent nodes."
                </p>
              </div>

              <div style={{ display: 'flex', gap: 16 }}>
                <button className="btn btn-primary" style={{ flex: 1, height: 56, fontWeight: 800 }} onClick={() => alert('TRIVEDA: Exporting high-fidelity PDF report to enterprise secure cloud...')}>Download PDF Report</button>
                <button className="btn btn-secondary" style={{ flex: 1, height: 56, fontWeight: 800 }} onClick={() => setShowReportModal(false)}>Close Overview</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Intelligence Modal */}
      {showCandidateModal && selectedCandidate && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2, 6, 23, 0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(10px)' }}>
          <div className="card" style={{ width: 800, padding: 0, background: 'white', border: 'none', borderRadius: 24, overflow: 'hidden' }}>
            <div style={{ padding: '32px 48px', background: 'var(--bg-hover)', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div className="avatar avatar-lg" style={{ background: selectedCandidate.color, color: 'white', fontWeight: 800 }}>{selectedCandidate.name[0]}</div>
                <div>
                  <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-900)', marginBottom: 4 }}>{selectedCandidate.name}</h2>
                  <div style={{ fontSize: 13, color: 'var(--text-500)', fontWeight: 700 }}>{selectedCandidate.role} · {selectedCandidate.type}</div>
                </div>
              </div>
              <button onClick={() => setShowCandidateModal(false)} className="btn btn-ghost" style={{ fontSize: 24 }}>&times;</button>
            </div>
            <div style={{ padding: 48 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, marginBottom: 40 }}>
                <div>
                  <h4 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 20 }}>Semantic Match Matrix</h4>
                  {[
                    { label: 'Technical Authority', score: 98 },
                    { label: 'Architectural Depth', score: 85 },
                    { label: 'Outcome Ownership', score: 92 },
                    { label: 'Cultural Alignment', score: 78 },
                  ].map(m => (
                    <div key={m.label} style={{ marginBottom: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, color: 'var(--text-900)', marginBottom: 6 }}>
                        <span>{m.label}</span>
                        <span>{m.score}%</span>
                      </div>
                      <div className="progress-bar" style={{ height: 4 }}><div className="progress-fill" style={{ width: `${m.score}%`, background: selectedCandidate.color }} /></div>
                    </div>
                  ))}
                </div>
                <div style={{ padding: 24, background: 'var(--bg-hover)', borderRadius: 20 }}>
                  <h4 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 16 }}>AI Recommendation</h4>
                  <p style={{ fontSize: 14, color: 'var(--text-900)', fontWeight: 600, lineHeight: 1.6 }}>
                    Candidate demonstrates an exceptional <strong>{selectedCandidate.retention} retention index</strong>. Neural analysis confirms deep expertise in {selectedCandidate.type}, with a career trajectory indicating readiness for high-velocity enterprise roles.
                  </p>
                  <div style={{ marginTop: 20, fontSize: 11, color: 'var(--success)', fontWeight: 800 }}>✓ RECOMMENDED FOR EXPEDITED HIRING</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button className="btn btn-primary" style={{ flex: 1, height: 48, fontWeight: 800 }} onClick={() => handleApprove(selectedCandidate.id)}>Approve for Technical Round</button>
                <button className="btn btn-secondary" style={{ flex: 1, height: 48, fontWeight: 800 }} onClick={() => setShowCandidateModal(false)}>Close Dossier</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Skill Map Modal */}
      {showSkillMap && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2, 6, 23, 0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(10px)' }}>
          <div className="card" style={{ width: 900, padding: 0, background: 'white', border: 'none', borderRadius: 24, overflow: 'hidden' }}>
            <div style={{ padding: '32px 48px', background: 'var(--text-900)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Global Talent Distribution</h2>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.5 }}>Real-Time Skill Node Mapping</p>
              </div>
              <button onClick={() => setShowSkillMap(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', fontSize: 24, cursor: 'pointer', width: 40, height: 40, borderRadius: '50%' }}>&times;</button>
            </div>
            <div style={{ padding: 48 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 48 }}>
                <div style={{ height: 400 }}>
                  <h4 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 24 }}>Demand vs. Supply Velocity</h4>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { skill: 'Rust', demand: 94, supply: 22 },
                      { skill: 'PyTorch', demand: 88, supply: 45 },
                      { skill: 'DeepSpeed', demand: 76, supply: 12 },
                      { skill: 'LLMOps', demand: 98, supply: 8 },
                      { skill: 'Kubernetes', demand: 65, supply: 58 },
                    ]} layout="vertical" margin={{ left: 40 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="skill" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 800, fill: 'var(--text-900)' }} />
                      <Tooltip cursor={{ fill: 'var(--bg-hover)' }} />
                      <Legend />
                      <Bar dataKey="demand" fill="var(--accent)" radius={[0, 4, 4, 0]} name="MNC Demand %" />
                      <Bar dataKey="supply" fill="var(--success)" radius={[0, 4, 4, 0]} name="Talent Supply %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="card" style={{ padding: 20, background: 'var(--bg-hover)', border: '1px solid var(--border-light)' }}>
                    <h5 style={{ fontSize: 11, fontWeight: 800, color: 'var(--accent)', marginBottom: 8 }}>NORTH AMERICA</h5>
                    <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-900)' }}>12% increase in Rust demand detected in Austin/SF nodes.</p>
                  </div>
                  <div className="card" style={{ padding: 20, background: 'var(--bg-hover)', border: '1px solid var(--border-light)' }}>
                    <h5 style={{ fontSize: 11, fontWeight: 800, color: 'var(--success)', marginBottom: 8 }}>EUROPE (DACH)</h5>
                    <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-900)' }}>High supply of Scalable Systems talent in Berlin/Zurich.</p>
                  </div>
                  <div className="card" style={{ padding: 20, background: 'var(--bg-hover)', border: '1px solid var(--border-light)' }}>
                    <h5 style={{ fontSize: 11, fontWeight: 800, color: 'var(--info)', marginBottom: 8 }}>ASIA PACIFIC</h5>
                    <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-900)' }}>Explosive growth in LLMOps nodes across Bangalore/Singapore.</p>
                  </div>
                </div>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', height: 56, fontWeight: 800, marginTop: 40 }} onClick={() => setShowSkillMap(false)}>Dismiss Intelligence Map</button>
            </div>
          </div>
        </div>
      )}

      {renderContent()}
    </div>
  )
}
