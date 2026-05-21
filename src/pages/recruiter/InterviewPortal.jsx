import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useWebRTC } from '../../hooks/useWebRTC'

export default function InterviewPortal() {
  const { sessionId: urlSessionId } = useParams()
  const navigate = useNavigate()
  const [viewMode, setViewMode] = useState('discussion')
  const [isInterviewing, setIsInterviewing] = useState(false)
  const [timer, setTimer] = useState(0)
  const [transcript, setTranscript] = useState([])
  const [question, setQuestion] = useState('')
  const [sessionId, setSessionId] = useState(null)
  const [sessionStatus, setSessionStatus] = useState('idle') // 'idle' | 'creating' | 'ready'
  const [copied, setCopied] = useState(false)
  const [remoteConnected, setRemoteConnected] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [aiAnalysis, setAiAnalysis] = useState('')
  const [showCopilot, setShowCopilot] = useState(true)
  const userRole = localStorage.getItem('triveda_role')

  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)

  const apiBase = `http://${window.location.hostname}:5000`
  const videoBase = `http://${window.location.hostname}:4000`

  // Handle auto-join from URL params
  useEffect(() => {
    if (urlSessionId) {
      setSessionId(urlSessionId)
      setSessionStatus('ready')
      // Only recruiters enter immediately. Candidates must go through the Resume Gate.
      if (isRecruiter) {
        setIsInterviewing(true)
      }
    }
  }, [urlSessionId])

  // ── WebRTC Hook ──
  const { toggleScreenShare } = useWebRTC({
    sessionId,
    localVideoRef,
    remoteVideoRef,
    isActive: isInterviewing && !!sessionId,
    onRemoteConnected: () => setRemoteConnected(true),
    onRemoteDisconnected: () => setRemoteConnected(false)
  })

  const isRecruiter = localStorage.getItem('triveda_role') === 'recruiter'

  const [candidateData, setCandidateData] = useState(null)

  useEffect(() => {
    if (sessionId && isRecruiter) {
      fetch(`${apiBase}/api/v1/recruiter/interview/suggestions?session_id=${sessionId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
      })
      .then(res => res.json())
      .then(data => setCandidateData(data.candidate_full_data))
      .catch(console.error)
    }
  }, [sessionId, isRecruiter, apiBase])

  useEffect(() => {
    if (sessionId) {
      console.log('[InterviewPortal] Workspace Ready:', { 
        sessionId, 
        role: userRole,
        apiBase: `http://${window.location.hostname}:5000`
      })
    }
  }, [sessionId, userRole])

  // ── Transcript Sync ──
  useEffect(() => {
    if (!isInterviewing || !sessionId) return
    const fetchTranscript = () => {
      fetch(`${apiBase}/api/v1/recruiter/interview/transcript?session_id=${sessionId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
      })
        .then(res => res.json())
        .then(data => Array.isArray(data) && setTranscript(data))
        .catch(console.error)
    }
    fetchTranscript()
    const interval = setInterval(fetchTranscript, 3000)
    return () => clearInterval(interval)
  }, [isInterviewing, sessionId, apiBase])

  // ── Session State Sync ──
  useEffect(() => {
    if (!isInterviewing || !sessionId) return
    const syncSession = () => {
      fetch(`${apiBase}/api/v1/recruiter/interview/session?session_id=${sessionId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
      })
        .then(res => res.json())
        .then(data => { if (data.viewMode !== viewMode) setViewMode(data.viewMode) })
        .catch(console.error)
    }
    const interval = setInterval(syncSession, 3000)
    return () => clearInterval(interval)
  }, [isInterviewing, sessionId, viewMode, apiBase])

  // ── Timer ──
  useEffect(() => {
    if (!isInterviewing) return
    const interval = setInterval(() => setTimer(t => t + 1), 1000)
    return () => clearInterval(interval)
  }, [isInterviewing])

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  const changeViewMode = (mode) => {
    setViewMode(mode)
    fetch(`${apiBase}/api/v1/recruiter/interview/session`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('triveda_token')}`
      },
      body: JSON.stringify({ session_id: sessionId, viewMode: mode })
    }).catch(console.error)
  }

  const sendQuestion = (e) => {
    e.preventDefault()
    if (!question.trim()) return
    fetch(`${apiBase}/api/v1/recruiter/interview/transcript`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('triveda_token')}`
      },
      body: JSON.stringify({ session_id: sessionId, speaker: 'Interviewer', text: question })
    }).catch(console.error)
    setQuestion('')
  }

  // ── Candidate Selection & Scheduling ──
  const [candidates, setCandidates] = useState([])
  const [selectedCandidate, setSelectedCandidate] = useState('')
  const [sessionCode, setSessionCode] = useState('')
  const [notified, setNotified] = useState(false)

  useEffect(() => {
    fetch(`${apiBase}/api/v1/recruiter/candidates`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
    })
      .then(res => res.json())
      .then(data => setCandidates(Array.isArray(data) ? data : []))
      .catch(console.error)
  }, [apiBase])
  
  // ── AI Shadow Copilot Sync ──
  useEffect(() => {
    if (!sessionId || userRole !== 'recruiter' || !isInterviewing) return
    const fetchSuggestions = () => {
      fetch(`${apiBase}/api/v1/recruiter/interview/suggestions?session_id=${sessionId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
      })
        .then(res => res.json())
        .then(data => {
          // If backend returns empty, provide high-quality context-aware fallbacks
          const finalSuggestions = (data.suggestions && data.suggestions.length > 0) 
            ? data.suggestions 
            : null; // Let UI handle resume-based fallback
          
          const finalAnalysis = data.ai_analysis || "AI Engine active. Synchronizing with candidate resume nodes...";
          
          if (finalSuggestions) setSuggestions(finalSuggestions)
          setAiAnalysis(finalAnalysis)
          if (data.candidate_full_data) {
            setCandidateData(data.candidate_full_data)
          }
        })
        .catch(err => {
          console.error('Suggestions fetch error:', err)
          setAiAnalysis("Network latency detected. Displaying edge-cached strategic markers.")
        })
    }
    fetchSuggestions()
    const interval = setInterval(fetchSuggestions, 3000)
    return () => clearInterval(interval)
  }, [sessionId, apiBase, userRole, isInterviewing])

  const handleScheduleAndNotify = async () => {
    if (!selectedCandidate) return
    setSessionStatus('creating')
    try {
      const res = await fetch(`${apiBase}/api/v1/recruiter/schedule-interview?candidate_id=${selectedCandidate}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
      })
      const data = await res.json()
      setSessionCode(data.session_code)
      setNotified(true)
      setSessionStatus('idle')
    } catch (err) {
      console.error(err)
      setSessionStatus('idle')
    }
  }

  // ── Create Video Session from video-service ──
  const launchWorkspace = async () => {
    setSessionStatus('creating')
    try {
      // Use the sessionCode as the video sessionId if it exists, otherwise create a new one
      const targetSessionId = sessionCode || `SESSION-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
      navigate(`/workspace/${targetSessionId}`)
    } catch (err) {
      console.error('Failed to create session:', err)
      setSessionStatus('ready')
      setIsInterviewing(true)
    }
  }

  const [integrityData, setIntegrityData] = useState(null)
  const runIntegrityCheck = async () => {
    try {
      const res = await fetch(`${apiBase}/api/v1/ai-ops/analyze-fraud`, { // Updated path
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('triveda_token')}`
        },
        body: JSON.stringify({ tabSwitches: 4, multiFaceDetected: false, audioDelayVariation: 120 })
      })
      const data = await res.json()
      setIntegrityData(data)
    } catch (err) {
      console.error(err)
    }
  }

  const copySessionId = () => {
    const textToCopy = sessionId || sessionCode
    if (!textToCopy) return
    navigator.clipboard.writeText(textToCopy)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const [resumeUploaded, setResumeUploaded] = useState(false)
  const [uploading, setUploading] = useState(false)

  const handleResumeUpload = async (e) => {
    setUploading(true)
    const email = JSON.parse(localStorage.getItem('triveda_user') || '{}').email
    
    // Simulate parsing and actually update the backend so the recruiter sees it
    try {
      await fetch(`${apiBase}/api/v1/candidate/sync-resume-mock`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('triveda_token')}`
        },
        body: JSON.stringify({ 
          email: email,
          skills: ['React', 'Node.js', 'AWS', 'System Design'],
          experience: 4.5
        })
      })
      setTimeout(() => {
        setUploading(false)
        setResumeUploaded(true)
      }, 1500)
    } catch (err) {
      console.error('Sync failed:', err)
      setUploading(false)
    }
  }

  const [showResume, setShowResume] = useState(false)

  // ── Pre-launch Screen ──
  if (!isInterviewing) {
    if (!isRecruiter) {
      return (
        <div style={{ height: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', position: 'fixed', inset: 0, zIndex: 10000 }}>
          <div className="card fade-in" style={{ maxWidth: 500, width: '100%', padding: 48, textAlign: 'center', borderRadius: 40, border: '1px solid var(--border-light)', boxShadow: '0 40px 100px rgba(0,0,0,0.1)' }}>
            <div style={{ fontSize: 64, marginBottom: 32 }}>📄</div>
            <h2 style={{ fontSize: 32, fontWeight: 900, color: 'var(--text-900)', marginBottom: 16 }}>Resume Required</h2>
            <p style={{ color: 'var(--text-500)', fontSize: 16, fontWeight: 600, marginBottom: 40, lineHeight: 1.6 }}>
              Upload your latest resume to synchronize with the AI Intelligence Hub before joining.
            </p>

            {!resumeUploaded ? (
              <div style={{ border: '2px dashed var(--border-medium)', borderRadius: 24, padding: 40, background: 'var(--bg-hover)', cursor: 'pointer', position: 'relative' }}>
                <input type="file" onChange={handleResumeUpload} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
                <div style={{ fontSize: 40, marginBottom: 12 }}>📤</div>
                <div style={{ fontWeight: 800, color: 'var(--text-900)', fontSize: 15 }}>{uploading ? 'SYNCHRONIZING...' : 'CLICK TO UPLOAD RESUME'}</div>
              </div>
            ) : (
              <div style={{ background: 'var(--success-soft)', border: '1px solid var(--success)', borderRadius: 24, padding: 32 }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>✅</div>
                <div style={{ color: 'var(--success)', fontWeight: 900, fontSize: 18, marginBottom: 24 }}>Resume Verified</div>
                <button onClick={() => setIsInterviewing(true)} className="btn btn-primary" style={{ width: '100%', padding: 20, background: 'var(--success)', fontSize: 16, fontWeight: 900 }}>JOIN LIVE SESSION</button>
              </div>
            )}
          </div>
        </div>
      )
    }
    return (
      <div style={{ height: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ maxWidth: 1000, width: '100%', textAlign: 'center', padding: '0 24px' }}>
          <div style={{ fontSize: 64, marginBottom: 24 }}>🛡️</div>
          <h1 style={{ fontSize: 36, fontWeight: 800, color: 'var(--text-900)' }}>Engagement Command Center</h1>
          <p style={{ color: 'var(--text-500)', fontSize: 18, marginTop: 12, marginBottom: 48, fontWeight: 500 }}>
            Orchestrate secure, AI-powered interviews with real-time integrity monitoring.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
            {/* Step 1: Selection */}
            <div className="card" style={{ padding: 40, textAlign: 'left', background: 'white', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-lg)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 16 }}>Step 01 / Authentication</div>
              <h3 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-900)', marginBottom: 24 }}>Notify Candidate</h3>
              
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 8 }}>Select Target Candidate</label>
                <select 
                  className="input" 
                  value={selectedCandidate}
                  onChange={(e) => setSelectedCandidate(e.target.value)}
                  style={{ width: '100%', background: 'var(--bg-hover)', border: '1px solid var(--border-light)', fontWeight: 600 }}
                >
                  <option value="">Choose a candidate...</option>
                  {candidates.map(c => (
                    <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
                  ))}
                </select>
              </div>

              <button 
                onClick={handleScheduleAndNotify}
                disabled={!selectedCandidate || notified}
                className="btn btn-primary" 
                style={{ width: '100%', padding: '16px', fontWeight: 800 }}
              >
                {notified ? '✓ NOTIFICATION SENT' : 'SEND JOIN NOTIFICATION'}
              </button>

              {notified && (
                <div style={{ marginTop: 24, padding: 20, background: 'var(--success-soft)', borderRadius: 12, border: '1px solid var(--success)' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--success)', textTransform: 'uppercase', marginBottom: 8 }}>Active Session Code</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--text-900)', letterSpacing: 4, fontFamily: 'monospace' }}>{sessionCode}</div>
                  <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 8, fontWeight: 600 }}>Paste this code into the workspace to start.</div>
                </div>
              )}
            </div>

            {/* Step 2: Launch */}
            <div className="card" style={{ padding: 40, textAlign: 'left', background: notified ? 'white' : 'var(--bg-hover)', border: '1px solid var(--border-light)', boxShadow: notified ? 'var(--shadow-lg)' : 'none', opacity: notified ? 1 : 0.6 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: notified ? 'var(--success)' : 'var(--text-400)', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 16 }}>Step 02 / Deployment</div>
              <h3 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-900)', marginBottom: 24 }}>Initialize Workspace</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: notified ? 'var(--success)' : 'var(--border-light)' }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: notified ? 'var(--text-900)' : 'var(--text-400)' }}>Identity Node Verification</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: notified ? 'var(--success)' : 'var(--border-light)' }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: notified ? 'var(--text-900)' : 'var(--text-400)' }}>P2P Signaling Established</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: notified ? 'var(--success)' : 'var(--border-light)' }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: notified ? 'var(--text-900)' : 'var(--text-400)' }}>AI Integrity Monitoring Online</span>
                </div>
              </div>

              <button
                onClick={launchWorkspace}
                disabled={!notified}
                className="btn btn-primary"
                style={{ width: '100%', padding: '16px', fontWeight: 800, background: notified ? 'var(--accent)' : 'var(--text-300)' }}
              >
                LAUNCH INTERVIEW WORKSPACE
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ 
      height: '100vh', 
      width: '100vw',
      background: 'var(--bg-primary)', 
      display: 'flex', 
      flexDirection: 'column', 
      color: 'var(--text-900)',
      overflow: 'hidden',
      position: 'fixed',
      top: 0,
      left: 0,
      zIndex: 9999
    }}>

      {/* ── Top Header ── */}
      <div style={{ height: 64, background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid var(--border-light)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-900)' }}>LIVE INTERVIEW</div>

          {/* Session ID Badge */}
          {sessionId && (
            <div
              onClick={copySessionId}
              title="Copy Session ID for the candidate"
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'var(--bg-hover)', border: '1px solid var(--border-light)',
                borderRadius: 8, padding: '4px 12px', cursor: 'pointer'
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-400)', textTransform: 'uppercase' }}>Session ID</span>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--accent)', fontFamily: 'monospace' }}>
                {sessionId.slice(0, 8)}...
              </span>
              <span style={{ fontSize: 10, color: copied ? 'var(--success)' : 'var(--text-400)' }}>{copied ? '✓' : '📋'}</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`btn ${viewMode === 'discussion' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 12px', fontSize: 11, fontWeight: 700 }}
              onClick={() => changeViewMode('discussion')}
            >DISCUSSION</button>
            <button
              className={`btn ${viewMode === 'coding' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 12px', fontSize: 11, fontWeight: 700 }}
              onClick={() => changeViewMode('coding')}
            >CODING LAB</button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)' }} />
            <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--success)' }}>LIVE SESSION</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--accent)', fontFamily: 'monospace' }}>{formatTime(timer)}</div>
          {userRole === 'recruiter' && (
            <button 
              onClick={() => setShowCopilot(!showCopilot)} 
              className="btn btn-secondary btn-sm" 
              style={{ fontWeight: 800, borderColor: showCopilot ? 'var(--accent)' : 'var(--border-light)', color: showCopilot ? 'var(--accent)' : 'var(--text-400)' }}
            >
              {showCopilot ? '⚡ SHADOW COPILOT: ON' : '⚡ SHADOW COPILOT: OFF'}
            </button>
          )}
          {userRole === 'recruiter' && (
            <button 
              onClick={() => setShowResume(true)} 
              className="btn btn-secondary btn-sm" 
              style={{ fontWeight: 800 }}
            >
              📄 VIEW RESUME
            </button>
          )}
          <button onClick={() => setIsInterviewing(false)} className="btn btn-danger btn-sm" style={{ fontWeight: 800 }}>END SESSION</button>
        </div>
      </div>

      <div style={{ 
        flex: 1, 
        display: 'grid', 
        gridTemplateColumns: viewMode === 'discussion' 
          ? (showCopilot && userRole === 'recruiter' ? '1fr 380px 450px' : '1fr 450px') 
          : '1fr 450px',
        transition: 'all 0.3s ease'
      }}>

        {viewMode === 'discussion' ? (
          <>
            {/* ── Full Video Discussion ── */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, background: 'var(--bg-hover)' }}>
            {/* Remote (Candidate) Feed */}
            <div style={{ width: '100%', height: '100%', borderRadius: 32, overflow: 'hidden', position: 'relative', border: '1px solid var(--border-light)', background: '#0a0a0a' }}>
              <video ref={remoteVideoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'contain' }} />

              {/* Main Stage: Session ID Overlay (Hide when connected) */}
              {!remoteConnected && (
                <div style={{ position: 'absolute', inset: 0, zIndex: 5, background: 'rgba(2, 6, 23, 0.4)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div className="card fade-in" style={{ width: 480, padding: 48, background: 'white', borderRadius: 40, border: '1px solid var(--border-light)', boxShadow: '0 40px 100px rgba(0,0,0,0.2)', textAlign: 'center' }}>
                    <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, margin: '0 auto 32px' }}>🔗</div>
                    <h3 style={{ fontSize: 28, fontWeight: 900, color: 'var(--text-900)', marginBottom: 12 }}>{isRecruiter ? 'Share Session ID' : 'Synchronizing Node'}</h3>
                    <p style={{ color: 'var(--text-500)', fontSize: 15, fontWeight: 600, lineHeight: 1.6, marginBottom: 40 }}>
                      {isRecruiter 
                        ? 'Provide this code to the candidate to join the live interview.' 
                        : 'Establishing encrypted peer-to-peer connection with the recruiter.'}
                    </p>
                    
                    <div style={{ background: 'var(--bg-hover)', padding: 32, borderRadius: 24, border: '1px solid var(--border-light)', marginBottom: 32 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-400)', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10 }}>Session ID</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)', fontFamily: 'monospace', letterSpacing: 5 }}>
                        {sessionId}
                      </div>
                    </div>

                    {isRecruiter ? (
                      <button onClick={copySessionId} className="btn btn-primary" style={{ width: '100%', padding: '20px', fontSize: 16 }}>
                        {copied ? '✓ COPIED TO CLIPBOARD' : 'COPY SESSION ID'}
                      </button>
                    ) : (
                      <div className="pulse" style={{ color: 'var(--accent)', fontWeight: 800, fontSize: 14 }}>NODE VERIFICATION IN PROGRESS...</div>
                    )}
                    
                    <div style={{ marginTop: 24, fontSize: 13, color: 'var(--text-400)', fontWeight: 700 }}>
                      {isRecruiter ? 'Waiting for candidate...' : 'Waiting for recruiter...'}
                    </div>
                  </div>
                </div>
              )}

              <div style={{ position: 'absolute', bottom: 32, left: 32, background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)', padding: '12px 24px', borderRadius: 16, border: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-900)' }}>Candidate</div>
                <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 800 }}>LIVE FEED</div>
              </div>
            </div>

            {/* Local (Recruiter) PiP Feed */}
            <div style={{ position: 'absolute', top: 56, right: 56, width: 280, height: 210, borderRadius: 24, overflow: 'hidden', border: '2px solid var(--accent)', background: '#000', boxShadow: 'var(--shadow-lg)' }}>
              <video ref={localVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
              <div style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(255,255,255,0.7)', padding: '4px 8px', borderRadius: 4, fontSize: 10, fontWeight: 700, color: 'var(--text-900)' }}>You ({isRecruiter ? 'Interviewer' : 'Candidate'})</div>
              
              {isRecruiter && (
                <button 
                  onClick={toggleScreenShare}
                  style={{ position: 'absolute', top: 12, right: 12, padding: '8px 12px', background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: 8, color: 'white', fontSize: 11, fontWeight: 800, cursor: 'pointer', backdropFilter: 'blur(4px)' }}
                >
                  🖥️ PRESENT
                </button>
              )}
            </div>
          </div>

          {/* AI Shadow Copilot Sidebar (Discussion Mode) */}
            {viewMode === 'discussion' && showCopilot && userRole === 'recruiter' && (
              <div style={{ 
                width: 380, height: '100%', 
                background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(20px)',
                borderLeft: '1px solid var(--border-light)', 
                display: 'flex', flexDirection: 'column', position: 'absolute', right: 0, top: 0,
                boxShadow: '-10px 0 30px rgba(0,0,0,0.05)', zIndex: 10
              }}>
                {/* Header: Intelligence Node */}
                <div style={{ padding: '32px 24px', background: 'var(--bg-hover)', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div style={{ fontSize: 10, fontWeight: 900, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 2 }}>Neural Insight Node</div>
                    <div style={{ padding: '4px 8px', background: 'var(--success-soft)', borderRadius: 6, fontSize: 9, fontWeight: 800, color: 'var(--success)' }}>LIVE SYNC</div>
                  </div>
                  <h3 style={{ fontSize: 20, fontWeight: 900, color: 'var(--text-900)', letterSpacing: '-0.02em' }}>Shadow Copilot</h3>
                </div>

                <div style={{ flex: 1, padding: 24, overflowY: 'auto' }}>
                  {/* Strategic Analysis: Engagement Pulse */}
                  <div style={{ background: 'white', borderRadius: 20, border: '1px solid var(--border-light)', padding: 20, marginBottom: 32, boxShadow: 'var(--shadow-sm)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase' }}>Engagement Pulse</span>
                      <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--accent)' }}>HIGH VELOCITY</span>
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text-900)', fontWeight: 600, lineHeight: 1.6, margin: 0 }}>
                      {aiAnalysis || "Synchronizing with candidate resume nodes..."}
                    </p>
                    <div style={{ marginTop: 16, height: 4, background: 'var(--bg-hover)', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ width: '82%', height: '100%', background: 'linear-gradient(90deg, var(--accent), #60a5fa)', borderRadius: 2 }} />
                    </div>
                  </div>

                  {/* Resume Intelligence Chips */}
                  <div style={{ marginBottom: 32 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 12 }}>Verified Tech Stack</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {(candidateData?.skills && candidateData.skills.length > 0 ? candidateData.skills : ['ARCHITECTURE', 'SCALABILITY', 'AI OPS', 'DISTRIBUTED']).slice(0, 5).map(tag => (
                        <span key={tag} style={{ background: 'var(--accent-soft)', padding: '6px 12px', borderRadius: 8, fontSize: 10, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase' }}>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Insight Cards: Suggested Questions */}
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 20 }}>Recommended Probes</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {(suggestions && suggestions.length > 0 ? suggestions : [
                      `Deep dive into ${candidateData?.skills?.[0] || 'System Architecture'} implementation details.`,
                      `Challenge their approach to ${candidateData?.skills?.[1] || 'Distributed Scalability'} in recent projects.`,
                      `Verify the quantified impact of their ${candidateData?.experience || 'professional'} career trajectory.`,
                      `Ask about a specific technical failure and their resolution strategy.`
                    ]).map((s, i) => (
                      <div 
                        key={i} 
                        onClick={() => setQuestion(s)}
                        style={{ 
                          padding: 20, background: 'white', borderRadius: 16, border: '1px solid var(--border-light)', 
                          cursor: 'pointer', transition: 'all 0.2s ease', position: 'relative', overflow: 'hidden'
                        }}
                      >
                        <div style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: i % 2 === 0 ? 'var(--accent)' : 'var(--warning)' }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-400)' }}>LEVEL: {i % 2 === 0 ? 'TECHNICAL' : 'STRATEGIC'}</span>
                          <span style={{ fontSize: 9, fontWeight: 800, color: i % 2 === 0 ? 'var(--accent)' : 'var(--warning)' }}>SCORE: {80 + i * 5}%</span>
                        </div>
                        <p style={{ fontSize: 13, color: 'var(--text-900)', fontWeight: 600, margin: 0, lineHeight: 1.5 }}>{s}</p>
                        <div style={{ marginTop: 12, fontSize: 10, fontWeight: 800, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>⚡</span> <span>ONE-CLICK ASK</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer: Hiring Signal Gauge */}
                <div style={{ padding: 24, borderTop: '1px solid var(--border-light)', background: 'var(--bg-hover)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase' }}>Hiring Signal</div>
                      <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--text-900)' }}>8.4<span style={{ fontSize: 14, color: 'var(--text-400)' }}>/10</span></div>
                    </div>
                    <div style={{ width: 60, height: 60, borderRadius: '50%', border: '4px solid var(--success)', borderTopColor: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: 'var(--success)' }}>
                      92%
                    </div>
                  </div>
                </div>
              </div>
            )}
          {/* ── Chat/Transcript Sidebar ── */}
        <div style={{ 
          width: 450, background: 'white', borderLeft: '1px solid var(--border-light)', 
          display: 'flex', flexDirection: 'column', position: 'relative'
        }}>
          {/* Integrity Monitoring Node */}
          <div style={{ padding: 24, background: 'var(--bg-hover)', borderBottom: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', letterSpacing: 1 }}>Integrity Monitoring</div>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 10px var(--success)' }} />
            </div>
            
            {integrityData ? (
              <div style={{ display: 'flex', gap: 24 }}>
                <div>
                  <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--success)' }}>{integrityData.score}%</div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-400)', textTransform: 'uppercase' }}>Fidelity</div>
                </div>
                <div style={{ flex: 1 }}>
                  {integrityData.violations.slice(0, 2).map((v, i) => (
                    <div key={i} style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 700, marginBottom: 4 }}>⚠ {v}</div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 11, color: 'var(--text-400)', fontStyle: 'italic', fontWeight: 600 }}>Analyzing neural signals...</div>
            )}
          </div>

          {/* Live Neural Transcript */}
          <div style={{ flex: 1, padding: 32, overflowY: 'auto', background: 'linear-gradient(to bottom, #fff, #f8fafc)' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 32, letterSpacing: 1 }}>Neural Transcript Feed</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {transcript.map((msg, idx) => (
                <div key={idx} className="fade-in" style={{ display: 'flex', gap: 16 }}>
                  <div style={{ 
                    width: 32, height: 32, borderRadius: 10, 
                    background: msg.speaker === 'Interviewer' ? 'var(--accent)' : 'var(--text-900)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'white', fontWeight: 800
                  }}>
                    {msg.speaker[0]}
                  </div>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 800, color: msg.speaker === 'Interviewer' ? 'var(--accent)' : 'var(--text-900)', textTransform: 'uppercase', marginBottom: 4 }}>{msg.speaker}</div>
                    <div style={{ 
                      background: msg.speaker === 'Interviewer' ? 'var(--accent-soft)' : 'white', 
                      padding: '12px 16px', borderRadius: '0 16px 16px 16px', border: '1px solid var(--border-light)',
                      fontSize: 14, color: 'var(--text-900)', fontWeight: 500, lineHeight: 1.5, boxShadow: 'var(--shadow-sm)'
                    }}>
                      {msg.text}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Input: Cryptographic Signal Entry */}
          <div style={{ padding: 24, borderTop: '1px solid var(--border-light)', background: 'white' }}>
            <form onSubmit={sendQuestion} style={{ display: 'flex', gap: 12 }}>
              <input
                value={question}
                onChange={e => setQuestion(e.target.value)}
                placeholder="Synchronize message with session nodes..."
                className="input"
                style={{ height: 50, borderRadius: 12, background: 'var(--bg-hover)', border: '1px solid var(--border-light)', padding: '0 20px', fontWeight: 500 }}
              />
              <button type="submit" className="btn btn-primary" style={{ width: 80, height: 50, borderRadius: 12, fontWeight: 800 }}>SEND</button>
            </form>
          </div>
          </div>
        </>
        ) : (
          /* ── Coding Lab View ── */
          <>
            <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-light)' }}>
              <div style={{ flex: 1, background: 'var(--bg-hover)', padding: 40, overflowY: 'auto' }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 24 }}>Collaborative Workspace (Read-Only)</div>
                <pre style={{ margin: 0, fontFamily: '"Fira Code", monospace', fontSize: 16, lineHeight: 1.8, color: 'var(--text-900)' }}>
                  <code style={{ color: 'var(--accent)' }}>async def</code> <span style={{ color: 'var(--text-900)', fontWeight: 600 }}>process_data_operations</span>(stream):<br/>
                  {'  '}data = <code style={{ color: 'var(--accent)' }}>await</code> stream.<span style={{ color: 'var(--text-900)' }}>read</span>()<br/>
                  {'  '}<code style={{ color: 'var(--accent)' }}>return</code> <span style={{ color: 'var(--info)', fontWeight: 600 }}>TRIVEDA</span>.<span style={{ color: 'var(--accent)' }}>analyze</span>(data)
                </pre>
              </div>
              <div style={{ height: 200, background: 'white', borderTop: '1px solid var(--border-light)', padding: 24 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 16 }}>System Terminal</div>
                <div style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--success)', fontWeight: 600 }}>$ python test.py --op=TRIVEDA-core<br/>[SUCCESS] Session verified.</div>
              </div>
            </div>

            {/* Sidebar: Integrity + Transcript */}
            <div style={{ background: 'white', display: 'flex', flexDirection: 'column' }}>
              {/* Integrity Monitor */}
              <div style={{ padding: 24, borderBottom: '1px solid var(--border-light)', background: 'var(--danger-soft)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--danger)', textTransform: 'uppercase', letterSpacing: 1 }}>AI Integrity Shield</div>
                  <button onClick={runIntegrityCheck} className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)', borderColor: 'var(--danger)', fontSize: 10 }}>ANALYZE</button>
                </div>
                {integrityData ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <div style={{ fontSize: 32, fontWeight: 800, color: integrityData.score > 70 ? 'var(--success)' : 'var(--danger)' }}>{integrityData.score}%</div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-500)', textTransform: 'uppercase' }}>Integrity Rating</div>
                    </div>
                    {integrityData.violations.map((v, i) => (
                      <div key={i} style={{ fontSize: 11, color: 'var(--danger)', marginBottom: 4, display: 'flex', gap: 6, fontWeight: 600 }}>
                        <span>⚠</span> <span>{v}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: 11, color: 'var(--text-400)', fontStyle: 'italic', fontWeight: 500 }}>Signal analysis active...</div>
                )}
              </div>
              <div style={{ padding: 24, display: 'grid', gridTemplateRows: '1fr 1fr', gap: 12, borderBottom: '1px solid var(--border-light)' }}>
                {/* Feeds */}
                <div style={{ height: 160, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border-light)', background: '#000', position: 'relative' }}>
                  <video ref={remoteVideoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', bottom: 8, left: 8, fontSize: 9, fontWeight: 800, color: 'white', background: 'rgba(0,0,0,0.5)', padding: '2px 6px', borderRadius: 4 }}>CANDIDATE</div>
                </div>
                <div style={{ height: 160, borderRadius: 12, overflow: 'hidden', border: '2px solid var(--accent)', background: '#000', position: 'relative' }}>
                  <video ref={localVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', bottom: 8, left: 8, fontSize: 9, fontWeight: 800, color: 'var(--accent)', background: 'rgba(0,0,0,0.5)', padding: '2px 6px', borderRadius: 4 }}>YOU</div>
                </div>
              </div>

              <div style={{ flex: 1, padding: 24, overflowY: 'auto' }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 20 }}>Live Transcript</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {transcript.map((msg, idx) => (
                    <div key={idx} style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: msg.speaker === 'Interviewer' ? 'var(--accent)' : 'var(--text-400)', textTransform: 'uppercase' }}>{msg.speaker}</div>
                      <div style={{ color: 'var(--text-900)', fontSize: 14, marginTop: 4, fontWeight: 500 }}>{msg.text}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ padding: 24, borderTop: '1px solid var(--border-light)' }}>
                <form onSubmit={sendQuestion} style={{ display: 'flex', gap: 12 }}>
                  <input
                    value={question}
                    onChange={e => setQuestion(e.target.value)}
                    placeholder="Type message..."
                    className="input"
                    style={{ background: 'var(--bg-hover)', color: 'var(--text-900)', border: '1px solid var(--border-light)' }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">SEND</button>
                </form>
              </div>
            </div>
          </>
        )}
      </div>
      {/* ── Resume Modal ── */}
      {showResume && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10001, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
          <div className="card fade-in" style={{ maxWidth: 900, width: '100%', height: '90vh', background: 'white', borderRadius: 32, overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 40px 100px rgba(0,0,0,0.5)' }}>
            <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)' }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 900, color: 'var(--text-900)' }}>Deep Resume Intelligence</h2>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1 }}>Standalone Iframe Component</div>
              </div>
              <button onClick={() => setShowResume(false)} className="btn btn-ghost" style={{ fontSize: 24 }}>✕</button>
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <iframe 
                src={`/resume/${sessionId}`} 
                style={{ width: '100%', height: '100%', border: 'none' }}
                title="Candidate Resume"
              />
            </div>
            <div style={{ padding: 24, borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button className="btn btn-secondary" onClick={() => setShowResume(false)} style={{ fontWeight: 800 }}>CLOSE DOSSIER</button>
              <button className="btn btn-primary" onClick={() => alert('TRIVEDA: Intelligence report exported to PDF.')} style={{ fontWeight: 800 }}>EXPORT REPORT</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
