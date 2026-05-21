import { useLocation, useNavigate } from 'react-router-dom'

const pageTitles = {
  '/recruiter': { title: 'Recruiter Dashboard', sub: 'Pipeline & Candidate Intelligence' },
  '/candidate': { title: 'Candidate Portal', sub: 'Your career, powered by AI' },
  '/admin':     { title: 'Admin Console', sub: 'System health & microservices' },
  '/reports':   { title: 'Reports & Analytics', sub: 'Hiring intelligence & forecasting' },
}

export default function Topbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const page = pageTitles[location.pathname] || { title: 'TRIVEDA', sub: '' }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{page.title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{page.sub}</div>
        </div>
      </div>
      <div className="topbar-right">
        <div style={{ display:'flex', gap:8 }}>
          {[
            { label:'Recruiter', path:'/recruiter', color:'var(--accent)' },
            { label:'Candidate', path:'/candidate', color:'var(--emerald)' },
            { label:'Admin', path:'/admin', color:'var(--violet)' },
            { label:'Reports', path:'/reports', color:'var(--amber)' },
          ].map(p => (
            <button
              key={p.path}
              className="btn btn-sm"
              onClick={() => navigate(p.path)}
              style={{
                background: location.pathname === p.path ? p.color : 'var(--bg-card)',
                color: location.pathname === p.path ? '#fff' : 'var(--text-secondary)',
                border: `1px solid ${location.pathname === p.path ? p.color : 'var(--border)'}`,
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginLeft:8 }}>
          <div style={{
            width:36, height:36, borderRadius:'50%',
            background:'linear-gradient(135deg,var(--accent),var(--violet))',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontWeight:700, fontSize:14, cursor:'pointer'
          }}>A</div>
        </div>
      </div>
    </header>
  )
}
