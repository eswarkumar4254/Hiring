import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function TenantAdminPortal() {
  const [users, setUsers] = useState([])
  const [tenant, setTenant] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [search, setSearch] = useState('')
  const [showProvision, setShowProvision] = useState(false)
  const [newUser, setNewUser] = useState({ email: '', full_name: '', role: 'candidate' })
  const [bulkLoading, setBulkLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  
  const navigate = useNavigate()
  const { user, token } = useAuth()
  const [dataLoading, setDataLoading] = useState(true)
  const apiBase = `http://${window.location.hostname}:5000`

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = () => {
    setDataLoading(true)
    Promise.all([
      fetch(`${apiBase}/api/v1/auth/users?tenant_id=${user.tenant_id}`, { headers: { 'Authorization': `Bearer ${token}` } }).then(res => res.json()),
      fetch(`${apiBase}/api/v1/billing/tenants/${user.tenant_id}`, { headers: { 'Authorization': `Bearer ${token}` } }).then(res => res.json())
    ])
    .then(([userData, tenantData]) => {
      setUsers(userData)
      setTenant(tenantData)
      setDataLoading(false)
    })
    .catch(err => { console.error(err); setDataLoading(false); })
  }

  const handleProvisionUser = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${apiBase}/api/v1/auth/provision-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newUser)
      })
      if (res.ok) {
        const created = await res.json()
        setUsers([...users, created])
        setShowProvision(false)
        setNewUser({ email: '', full_name: '', role: 'candidate' })
        alert('User provisioned successfully.')
      } else {
        const err = await res.json()
        alert(`Provisioning Failed: ${err.detail}`)
      }
    } catch (err) { alert(`Network Error: ${err.message}`) }
  }

  const handleDownloadTemplate = async () => {
    setDownloading(true)
    try {
      const res = await fetch(`${apiBase}/api/v1/auth/excel-template?token=${token}`)
      if (!res.ok) throw new Error('Download failed')
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `TRIVEDA_candidate_template.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (err) { alert(`Download Error: ${err.message}`) }
    finally { setDownloading(false) }
  }

  const handleBulkUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setBulkLoading(true)
    const formData = new FormData()
    formData.append('file', file)
    try {
      const res = await fetch(`${apiBase}/api/v1/auth/bulk-provision`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      })
      if (res.ok) {
        alert('Bulk provisioning complete.')
        fetchData()
      } else {
        const data = await res.json()
        alert(`Bulk Upload Failed: ${data.detail}`)
      }
    } catch (err) { alert(`Bulk Upload Error: ${err.message}`) }
    finally { setBulkLoading(false) }
  }

  const isEducational = tenant?.tenant_type === 'educational'
  const filteredUsers = users.filter(u => u.full_name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))

  const theme = {
    bg: '#f8fafc',
    card: '#ffffff',
    text: '#0f172a',
    textMuted: '#64748b',
    primary: '#4f46e5',
    border: '#e2e8f0',
    accent: '#f1f5f9'
  }

  if (dataLoading) return <div style={{ padding: '48px 64px' }}>Loading Dashboard...</div>

  return (
    <div style={{ padding: '48px 64px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-1px', margin: 0 }}>
            {showProvision ? 'Provisioning Control' : selectedUser ? selectedUser.full_name : 'Dashboard'}
          </h1>
          <p style={{ color: theme.textMuted, marginTop: 4 }}>{showProvision ? 'Initialize secure organizational nodes' : selectedUser ? 'Individual Node Configuration' : 'Organizational analytics and management'}</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <StatPill label="Total Members" value={users.length} theme={theme} />
          <StatPill label="Balance" value={`${user.credits} CR`} theme={theme} />
        </div>
      </header>

      {showProvision ? (
        <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 32 }}>
          <div style={{ background: theme.card, border: `1px solid ${theme.border}`, borderRadius: 16, padding: 32 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Single Provisioning</h3>
            <form onSubmit={handleProvisionUser} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <InputGroup label="Full Name" placeholder="John Doe" value={newUser.full_name} onChange={v => setNewUser({...newUser, full_name: v})} theme={theme} />
              <InputGroup label="Email Address" placeholder="john@example.com" value={newUser.email} onChange={v => setNewUser({...newUser, email: v})} theme={theme} />
              {!isEducational && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: theme.textMuted, textTransform: 'uppercase' }}>User Role</label>
                  <select value={newUser.role} onChange={e=>setNewUser({...newUser, role: e.target.value})} style={InputStyle(theme)}>
                    <option value="recruiter">Recruiter</option>
                    <option value="candidate">Candidate</option>
                  </select>
                </div>
              )}
              <button type="submit" style={{ marginTop: 12, padding: '14px', background: theme.primary, color: 'white', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>Register Member</button>
            </form>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ background: theme.card, border: `1px solid ${theme.border}`, borderRadius: 16, padding: 32 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Bulk Import</h3>
              <p style={{ fontSize: 13, color: theme.textMuted, marginBottom: 24 }}>Upload an Excel file to provision multiple members at once.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <button onClick={handleDownloadTemplate} disabled={downloading} style={OutlineButton(theme)}>
                  {downloading ? 'Preparing...' : '📥 Download Template'}
                </button>
                <label style={{ ...OutlineButton(theme), background: theme.text, color: 'white', border: 'none', textAlign: 'center' }}>
                  {bulkLoading ? 'Processing...' : '📤 Upload Spreadsheet'}
                  <input type="file" accept=".xlsx" onChange={handleBulkUpload} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
          </div>
        </div>
      ) : selectedUser ? (
        <div className="fade-in">
          <button onClick={()=>setSelectedUser(null)} style={{ background: 'none', border: 'none', color: theme.primary, fontWeight: 700, cursor: 'pointer', marginBottom: '24px', padding: 0 }}>← Back to Dashboard</button>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
            <InfoBox label="Designation" value={selectedUser.role.toUpperCase()} theme={theme} />
            <InfoBox label="Credits" value={`${selectedUser.credits} CR`} theme={theme} />
            <InfoBox label="Status" value="ACTIVE" theme={theme} />
          </div>
          <div style={{ marginTop: 32, background: theme.card, border: `1px solid ${theme.border}`, borderRadius: 16, padding: 32 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Module Access</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
              {['ai-interview', 'mcq-assessment', 'resume-parsing', 'skills-radar'].map(f => (
                <div key={f} style={{ padding: '16px 20px', borderRadius: 12, border: `1px solid ${theme.border}`, display: 'flex', alignItems: 'center', gap: 12, background: theme.bg }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: theme.primary }} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{f.toUpperCase().replace('-', ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, marginBottom: 40 }}>
            <ActionTile icon="📝" label="New Assessment" desc="AI MCQ Builder" onClick={() => navigate('/admin/qgs/generate')} theme={theme} />
            <ActionTile icon="➕" label="Provisioning" desc="Onboard members" onClick={() => setShowProvision(true)} theme={theme} />
            <ActionTile icon="📚" label="Repository" desc="Question Bank" onClick={() => navigate('/admin/qgs/questions')} theme={theme} />
            <ActionTile icon="🎯" label="Exams" desc="Session Manager" onClick={() => navigate('/admin/qgs/exams')} theme={theme} />
          </div>

          <div style={{ background: theme.card, border: `1px solid ${theme.border}`, borderRadius: 16, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '24px 32px', borderBottom: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Roster</h3>
              <input placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} style={{ ...InputStyle(theme), width: 250, padding: '8px 16px' }} />
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ background: theme.bg }}>
                <tr style={{ textAlign: 'left' }}>
                  <th style={ThStyle(theme)}>Member</th>
                  <th style={ThStyle(theme)}>Role</th>
                  <th style={ThStyle(theme)}>Credits</th>
                  <th style={ThStyle(theme)}></th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(u => (
                  <tr key={u.id} onClick={() => setSelectedUser(u)} style={{ borderBottom: `1px solid ${theme.border}`, cursor: 'pointer' }} className="row-hover">
                    <td style={TdStyle}>
                      <div style={{ fontWeight: 600 }}>{u.full_name}</div>
                      <div style={{ fontSize: 12, color: theme.textMuted }}>{u.email}</div>
                    </td>
                    <td style={TdStyle}><span style={{ fontSize: 11, fontWeight: 700, color: theme.textMuted }}>{u.role.toUpperCase()}</span></td>
                    <td style={TdStyle}><span style={{ fontWeight: 700 }}>{u.credits}</span></td>
                    <td style={{ ...TdStyle, textAlign: 'right' }}><span style={{ color: theme.primary }}>Manage →</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <style>{`
        .row-hover:hover { background: #f8fafc !important; }
        .fade-in { animation: fadeIn 0.3s ease-out; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(5px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  )
}

function StatPill({ label, value, theme }) {
  return (
    <div style={{ padding: '8px 20px', background: 'white', border: `1px solid ${theme.border}`, borderRadius: 100, display: 'flex', gap: 12, alignItems: 'center' }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: theme.textMuted, textTransform: 'uppercase' }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 800 }}>{value}</span>
    </div>
  )
}

function ActionTile({ icon, label, desc, onClick, theme }) {
  return (
    <div onClick={onClick} style={{ background: 'white', border: `1px solid ${theme.border}`, borderRadius: 16, padding: 24, cursor: 'pointer', transition: 'transform 0.15s' }}>
      <div style={{ fontSize: 24, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12, color: theme.textMuted }}>{desc}</div>
    </div>
  )
}

function InfoBox({ label, value, theme }) {
  return (
    <div style={{ background: 'white', border: `1px solid ${theme.border}`, borderRadius: 16, padding: 24 }}>
      <div style={{ fontSize: 10, fontWeight: 800, color: theme.textMuted, textTransform: 'uppercase', marginBottom: 12 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 800 }}>{value}</div>
    </div>
  )
}

function InputGroup({ label, placeholder, value, onChange, theme }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: theme.textMuted, textTransform: 'uppercase' }}>{label}</label>
      <input placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)} style={InputStyle(theme)} required />
    </div>
  )
}

const InputStyle = (t) => ({ padding: '12px 16px', borderRadius: 10, border: `1px solid ${t.border}`, background: '#fcfcfd', fontSize: 14, color: t.text, outline: 'none' })
const OutlineButton = (t) => ({ width: '100%', padding: '12px', borderRadius: 10, border: `1px solid ${t.border}`, background: 'white', color: t.text, fontWeight: 600, fontSize: 13, cursor: 'pointer' })
const ThStyle = (t) => ({ padding: '16px 32px', fontSize: 11, color: t.textMuted, textTransform: 'uppercase', fontWeight: 800 })
const TdStyle = { padding: '20px 32px', fontSize: 14 }
