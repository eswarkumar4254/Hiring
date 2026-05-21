import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { section: 'Personal Intelligence', items: [
    { id: 'perf', icon: '🏠', label: 'My Performance', path: '/candidate' },
    { id: 'interviews', icon: '🛰️', label: 'Secure Interviews', path: '/candidate', featureId: 'secure-interview' },
    { id: 'profile', icon: '👤', label: 'professional Identity', path: '/candidate/profile' },
    { id: 'radar', icon: '🕸️', label: 'Competency Radar', path: '/candidate' },
    { id: 'lsrw', icon: '🎧', label: 'Language Proficiency', path: '/candidate/lsrw' },
    { id: 'qgs', icon: '📝', label: 'MCQ Assessments', path: '/candidate/qgs/dashboard' },
  ]},
  { section: 'Global Career Path', items: [
    { id: 'dash', icon: '▦', label: 'Candidate Dashboard', path: '/candidate' },
    { id: 'match', icon: '🎯', label: 'Alignment Intelligence', path: '/candidate' },
    { id: 'jobs', icon: '🔍', label: 'Market Explorer', path: '/candidate' },
    { id: 'saved', icon: '⭐', label: 'Saved Operations', path: '/candidate' },
    { id: 'apps', icon: '📋', label: 'Active Applications', path: '/candidate' },
  ]},
  { section: 'Optimization', items: [
    { id: 'coach', icon: '🤖', label: 'AI Strategy Coach', path: '/candidate' },
    { id: 'roadmap', icon: '🎯', label: 'Growth Roadmap', path: '/candidate' },
    { id: 'salary', icon: '📈', label: 'Salary Benchmarking', path: '/candidate' },
    { id: 'prep', icon: '🎙️', label: 'Smart Interview Prep', path: '/candidate', featureId: 'smart-interview-prep' },
  ]},
]

export default function CandidateLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [activeId, setActiveId] = useState('dash')
  const { user, balance, hasFeature, logout, loading } = useAuth()
  
  const calculateSync = () => {
    if (!user) return 0
    let points = 0
    if (user.full_name) points += 20
    if (user.email) points += 20
    if (user.profile_pic_url) points += 20
    if (user.title) points += 10
    if (user.biometric_status === 'verified') points += 20
    if (balance > 0) points += 10
    if (user.biometric_status === 'flagged') points -= 15
    return Math.max(0, Math.min(points, 100))
  }
  const syncProgress = calculateSync()
  const userName = user?.full_name || 'Candidate'
  const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase()

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin' && user.role !== 'candidate')) {
      navigate('/login', { replace: true })
    }
  }, [user, loading])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const handleNav = (item) => {
    const isLocked = item.featureId && !hasFeature(item.featureId)
    if (isLocked) {
      alert('MODULE LOCKED: This AI feature is not active for your account. Please contact your administrator.')
      return
    }
    setActiveId(item.id)
    navigate(item.path)
  }

  return (
    <div className="layout candidate-theme">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
          <div className="logo-icon">T</div>
          <div>
            <span className="logo-text">TRIVEDA</span>
            <div style={{ fontSize: 9, color: 'var(--accent)', fontWeight: 800, letterSpacing: '1px', marginTop: -2, textTransform: 'uppercase' }}>Talent Portal</div>
          </div>
        </div>

        {/* Candidate Profile Card */}
        <div style={{ padding: '24px 20px 0' }}>
          <div style={{ padding: '20px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
              <div className="avatar avatar-md" style={{ background: 'var(--accent)', color: 'white' }}>
                {user?.profile_pic_url ? (
                  <img src={user.profile_pic_url} alt="Profile" />
                ) : (
                  userInitials
                )}
              </div>
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-900)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.full_name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-500)', fontWeight: 700 }}>{user?.title || 'Candidate'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 10, fontWeight: 800, color: user?.biometric_status === 'flagged' ? 'var(--danger)' : 'var(--text-400)', textTransform: 'uppercase' }}>
                {loading ? 'Refreshing...' : user?.biometric_status === 'flagged' ? 'Security Weakness' : 'Node Integrity'}
              </span>
              <span style={{ fontSize: 11, fontWeight: 800, color: user?.biometric_status === 'flagged' ? 'var(--danger)' : 'var(--accent)' }}>{syncProgress}%</span>
            </div>
            <div className="progress-bar" style={{ height: 4, background: user?.biometric_status === 'flagged' ? 'var(--danger-soft)' : 'var(--border-light)' }}>
              <div className="progress-fill" style={{ width: `${syncProgress}%`, background: user?.biometric_status === 'flagged' ? 'var(--danger)' : 'var(--accent)' }} />
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(section => {
            const visibleItems = section.items.filter(item => {
              if (item.id === 'lsrw') return user?.tenant_type === 'educational'
              return true
            })
            if (visibleItems.length === 0) return null

            return (
              <div key={section.section} style={{ marginBottom: 24 }}>
                <div className="nav-label">{section.section}</div>
                  {visibleItems.map(item => {
                    const isLocked = item.featureId && !hasFeature(item.featureId)
                    return (
                      <div
                        key={item.id}
                        className={`nav-item ${activeId === item.id ? 'active' : ''}`}
                        onClick={() => handleNav(item)}
                        style={{ opacity: isLocked ? 0.4 : 1, position: 'relative' }}
                      >
                        <span style={{ fontSize: 16, opacity: activeId === item.id ? 1 : 0.6 }}>{item.icon}</span>
                        <span style={{ flex: 1 }}>{item.label}</span>
                        {isLocked && <span style={{ fontSize: 10 }}>🔒</span>}
                      </div>
                    )
                  })}
              </div>
            )
          })}
        </nav>

        <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-light)' }}>
          <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', fontSize: 13, fontWeight: 700 }} onClick={handleLogout}>
            <span style={{ fontSize: 16 }}>🚪</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        <header className="topbar" style={{ padding: '0 32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 32, flex: 1 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-900)' }}>Global Talent Console</h2>
              <p style={{ fontSize: 10, color: 'var(--text-400)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.5 }}>Operational Node: SYNCED</p>
            </div>
            
            <div style={{ position: 'relative', maxWidth: '400px', width: '100%' }}>
              <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 14, opacity: 0.5 }}>🔍</span>
              <input 
                type="text" 
                placeholder="Search market nodes, roles, or insights..." 
                style={{ width: '100%', padding: '10px 14px 10px 40px', background: 'var(--bg-hover)', border: '1px solid var(--border-light)', borderRadius: 10, fontSize: 13, fontWeight: 500 }}
              />
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <div style={{ display: 'flex', gap: 16 }}>
              <div style={{ fontSize: 18, cursor: 'pointer', opacity: 0.6 }} title="Notifications">🔔</div>
              <div style={{ fontSize: 18, cursor: 'pointer', opacity: 0.6 }} title="Settings">⚙️</div>
              <div style={{ fontSize: 18, cursor: 'pointer', opacity: 0.6 }} title="Help">❓</div>
            </div>
            <div style={{ height: 32, width: 1, background: 'var(--border-light)' }}></div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--text-900)' }}>{balance} <span style={{ fontSize: 10, opacity: 0.5 }}>CR</span></div>
              <div style={{ fontSize: 9, color: 'var(--accent)', fontWeight: 800, letterSpacing: 1 }}>ACCOUNT BALANCE</div>
            </div>
            <div 
              className="avatar avatar-sm" 
              style={{ cursor: 'pointer', border: '1px solid var(--border-light)' }} 
              onClick={() => navigate('/candidate/profile')}
            >
              {user?.profile_pic_url ? (
                <img src={user.profile_pic_url} alt="Profile" />
              ) : (
                userInitials
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          <Outlet context={{ user, activeId, setActiveId }} />
        </div>
      </div>
    </div>
  )
}
