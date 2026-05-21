import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { section: 'Intelligence', items: [
    { id: 'ov', icon: '▦', label: 'Overview Console', path: '/recruiter' },
  ]},
  { section: 'Hiring Operations', items: [
    { id: 'pipe', icon: '🏗️', label: 'ATS Pipeline', path: '/recruiter', tab: 'pipeline' },
    { id: 'pool', icon: '👥', label: 'Talent Pool', path: '/recruiter', tab: 'candidates' },
    { id: 'int', icon: '📽️', label: 'Interview Portal', path: '/recruiter/interviews', featureId: 'ai-interview' },
    { id: 'jobs', icon: '💼', label: 'Global Job Listings', path: '/recruiter' },
  ]},
  { section: 'AI Modules', items: [
    { id: 'match', icon: '🎯', label: 'Alignment Intelligence', path: '/recruiter', featureId: 'resume-intelligence' },
    { id: 'exp', icon: '🔍', label: 'Explainability Dashboard', path: '/recruiter', featureId: 'shadow-copilot' },
  ]},
]

export default function RecruiterLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [activeId, setActiveId] = useState('ov')
  const { user, balance, hasFeature, logout, loading } = useAuth()
  
  const userName = user?.full_name || 'Recruiter'
  const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase()

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin' && user.role !== 'recruiter')) {
      navigate('/login', { replace: true })
    }
  }, [user, loading])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const handleNav = (item) => {
    setActiveId(item.id)
    navigate(item.path)
  }

  return (
    <div className="layout recruiter-theme">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
          <div className="logo-icon">T</div>
          <div>
            <span className="logo-text">TRIVEDA</span>
            <div style={{ fontSize: 9, color: 'var(--accent)', fontWeight: 800, letterSpacing: '1px', marginTop: -2, textTransform: 'uppercase' }}>Hiring Suite</div>
          </div>
        </div>

        {/* Global User Profile */}
        <div style={{ padding: '24px 20px 0' }}>
          <div style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: 14, background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
            <div className="avatar avatar-md" style={{ background: 'var(--accent)', color: 'white', fontWeight: 800 }}>{userInitials}</div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-900)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{userName}</div>
              <div style={{ fontSize: 11, color: 'var(--text-500)', fontWeight: 700 }}>Enterprise Partner</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(section => (
            <div key={section.section} style={{ marginBottom: 24 }}>
              <div className="nav-label">{section.section}</div>
                {section.items.map(item => {
                  const isLocked = item.featureId && !hasFeature(item.featureId)
                  return (
                    <div
                      key={item.id}
                      className={`nav-item ${activeId === item.id ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                      onClick={() => isLocked ? alert('MODULE LOCKED: Please activate this feature in the CMS Portal or Upgrade your Plan.') : handleNav(item)}
                      style={{ opacity: isLocked ? 0.4 : 1, position: 'relative' }}
                    >
                      <span style={{ fontSize: 16, opacity: activeId === item.id ? 1 : 0.6 }}>{item.icon}</span>
                      <span style={{ flex: 1 }}>{item.label}</span>
                      {isLocked && <span style={{ fontSize: 10 }}>🔒</span>}
                    </div>
                  )
                })}
            </div>
          ))}
        </nav>

        <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, paddingLeft: 12 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)' }} />
            <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-400)', letterSpacing: 0.5 }}>SYSTEM STATUS: ACTIVE</span>
          </div>
          <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', fontSize: 13, fontWeight: 700 }} onClick={handleLogout}>
            <span style={{ fontSize: 16 }}>🚪</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-900)' }}>Recruiter Console</h2>
              <p style={{ fontSize: 11, color: 'var(--text-400)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>Executive Talent Acquisition Suite</p>
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--text-900)' }}>{balance} <span style={{ fontSize: 10, opacity: 0.5 }}>CR</span></div>
              <div style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 800 }}>LIVE BALANCE SYNC</div>
            </div>
            <div className="badge badge-success" style={{ fontWeight: 800 }}>{user?.role?.toUpperCase()}</div>
            <div className="avatar avatar-sm" style={{ cursor: 'pointer', border: '1px solid var(--border-light)', fontWeight: 800 }}>{userInitials}</div>
          </div>
        </header>

        <div className="page-content">
          <Outlet context={{ activeId }} />
        </div>
      </div>
    </div>
  )
}
