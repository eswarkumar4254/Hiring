import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()

  const isAdmin = user?.role?.toLowerCase() === 'admin'
  const isCandidate = user?.role?.toLowerCase() === 'candidate'

  const navSections = [
    {
      label: 'Main',
      items: [
        { icon: '🏠', label: 'Dashboard', path: isCandidate ? '/candidate' : '/recruiter' },
        { icon: '👤', label: 'My Profile', path: '/candidate/profile', show: isCandidate },
      ].filter(i => i.show !== false)
    },
    {
      label: 'Assessments',
      items: [
        { icon: '📝', label: 'MCQ Generator', path: '/admin/qgs/generate', show: isAdmin },
        { icon: '📚', label: 'Question Bank', path: '/admin/qgs/questions', show: isAdmin },
        { icon: '🎯', label: 'Exam Manager', path: '/admin/qgs/exams', show: isAdmin },
        { icon: '📋', label: 'MCQ Dashboard', path: '/candidate/qgs/dashboard', show: isCandidate },
        { icon: '🎧', label: 'LSRW Module', path: '/candidate/lsrw', show: isCandidate },
      ].filter(i => i.show)
    },
    {
      label: 'Portals',
      items: [
        { icon: '⚙️', label: 'Admin Console', path: '/admin/dashboard', show: isAdmin },
        { icon: '👤', label: 'Candidate Portal', path: '/candidate', show: !isCandidate },
      ].filter(i => i.show !== false)
    },
  ]

  return (
    <aside className="sidebar">
      <div className="sidebar-logo" style={{ cursor:'pointer' }} onClick={() => navigate('/')}>
        <div className="logo-icon">I</div>
        <span className="logo-text">TRIVEDA</span>
      </div>

      <nav className="sidebar-nav">
        {navSections.map(section => (
          <div key={section.label}>
            <div className="nav-section-label">{section.label}</div>
            {section.items.map(item => (
              <div
                key={item.label}
                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <span className="nav-icon" style={{ fontSize: 16 }}>{item.icon}</span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="nav-item" onClick={() => navigate('/')}>
          <span className="nav-icon" style={{ fontSize: 16 }}>🚪</span>
          <span>Back to Home</span>
        </div>
      </div>
    </aside>
  )
}
