import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useState, useEffect } from 'react'

export default function AdminLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading: authLoading, logout, token } = useAuth()
  const [tenant, setTenant] = useState(null)
  const apiBase = `http://${window.location.hostname}:5000`

  useEffect(() => {
    if (authLoading) return
    if (!user || user.role?.toLowerCase() !== 'admin') { navigate('/admin'); return; }
    
    if (user.tenant_id && !tenant) {
      fetch(`${apiBase}/api/v1/billing/tenants/${user.tenant_id}`, { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(setTenant)
        .catch(console.error)
    }
  }, [authLoading, user, navigate, token, tenant])

  if (authLoading) return null

  const isEducational = tenant?.tenant_type === 'educational'
  const theme = {
    bg: '#f8fafc',
    sidebar: '#ffffff',
    text: '#0f172a',
    textMuted: '#64748b',
    primary: '#4f46e5',
    border: '#e2e8f0',
    accent: '#f1f5f9'
  }

  const navItems = [
    { label: isEducational ? 'Students' : 'Team', icon: '👥', path: '/admin/dashboard' },
    { label: 'Provisioning', icon: '➕', path: '/admin/dashboard', action: 'showProvision' }, // Special case handled in dashboard
    { label: 'AI MCQ Generator', icon: '📝', path: '/admin/qgs/generate' },
    { label: 'Manual Designer', icon: '🎨', path: '/admin/qgs/design' },
    { label: 'Question Bank', icon: '📚', path: '/admin/qgs/questions' },
    { label: 'Exam Manager', icon: '🎯', path: '/admin/qgs/exams' },
    { label: 'Performance', icon: '📊', path: '/admin/reports' },
  ]

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: theme.bg, color: theme.text, fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Sidebar */}
      <aside style={{ width: 280, background: theme.sidebar, borderRight: `1px solid ${theme.border}`, display: 'flex', flexDirection: 'column', position: 'fixed', height: '100vh' }}>
        <div style={{ padding: '40px 24px', borderBottom: `1px solid ${theme.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{ width: 32, height: 32, background: theme.primary, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 900 }}>I</div>
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>{tenant?.name || 'Loading...'}</h2>
          </div>
          <div style={{ fontSize: 10, color: theme.textMuted, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>{isEducational ? 'Education Hub' : 'Enterprise Console'}</div>
        </div>

        <nav style={{ flex: 1, padding: '24px 16px', overflowY: 'auto' }}>
          {navItems.map((item, idx) => {
            const active = location.pathname === item.path
            return (
              <div key={idx} onClick={() => navigate(item.path)} style={{ 
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', borderRadius: 8, cursor: 'pointer', marginBottom: 4,
                background: active ? theme.accent : 'transparent',
                color: active ? theme.primary : theme.textMuted,
                transition: 'all 0.15s', fontWeight: active ? 700 : 500, fontSize: 14
              }}>
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </div>
            )
          })}
        </nav>

        <div style={{ padding: 24, borderTop: `1px solid ${theme.border}` }}>
          <button onClick={logout} style={{ width: '100%', padding: '12px', borderRadius: 8, border: `1px solid ${theme.border}`, background: 'white', color: theme.textMuted, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>Logout</button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, marginLeft: 280, overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  )
}
