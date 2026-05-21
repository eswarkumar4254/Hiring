import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
const API_BASE = `http://${window.location.hostname}:5000`

function DashboardView() {
  return (
    <div className="fade-in">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
        {[
          { label: 'Platform Nodes', value: 'Active', color: '#10b981' },
          { label: 'Global Traffic', value: '98.2%', color: '#64748b' },
          { label: 'Security Status', value: 'Locked', color: '#64748b' }
        ].map((stat, i) => (
          <div key={i} style={{ padding: 32, background: 'white', border: '1px solid #e2e8f0', borderRadius: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>{stat.label}</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#1e293b' }}>{stat.value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function TenantListView() {
  const [tenants, setTenants] = useState([])
  const { token } = useAuth()

  useEffect(() => {
    fetch(`${API_BASE}/api/v1/billing/tenants`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(setTenants)
    .catch(console.error)
  }, [token])

  return (
    <div className="fade-in">
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', background: 'white' }}>
              <th colSpan="4" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#1e293b' }}>Active Infrastructure Inventory</div>
                  <button 
                    onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'tenants' }))}
                    style={{ padding: '10px 20px', background: '#1e293b', color: 'white', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                  >+ Add New Organization</button>
                </div>
              </th>
            </tr>
            <tr style={{ textAlign: 'left', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <th style={{ padding: '16px 24px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Organization</th>
              <th style={{ padding: '16px 24px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Type</th>
              <th style={{ padding: '16px 24px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Provisioned Quotas</th>
              <th style={{ padding: '16px 24px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map(t => (
              <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '20px 24px', fontWeight: 700, color: '#1e293b' }}>{t.name}</td>
                <td style={{ padding: '20px 24px' }}>
                  <span style={{ fontSize: 10, fontWeight: 800, background: '#f1f5f9', color: '#64748b', padding: '4px 10px', borderRadius: 6 }}>{t.tenant_type.toUpperCase()}</span>
                </td>
                <td style={{ padding: '20px 24px', color: '#64748b', fontSize: 13, fontWeight: 600 }}>
                  {t.tenant_type === 'company' ? (
                    <span>Recruiters: <b style={{ color: '#1e293b' }}>{t.recruiter_limit}</b> | Candidates: <b style={{ color: '#1e293b' }}>{t.candidate_limit}</b></span>
                  ) : (
                    <span>Candidates: <b style={{ color: '#1e293b' }}>{t.candidate_limit}</b></span>
                  )}
                </td>
                <td style={{ padding: '20px 24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: '#10b981' }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} /> ACTIVE
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TenantProvisioningHub() {
  const [name, setName] = useState('')
  const [domain, setDomain] = useState('')
  const [type, setType] = useState('company')
  const [recLimit, setRecLimit] = useState(10)
  const [canLimit, setCanLimit] = useState(100)
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPass, setAdminPass] = useState('')
  const [adminName, setAdminName] = useState('')
  
  const { token } = useAuth()

  const handleProvision = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/provision-tenant`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          tenant_in: { name, domain, tenant_type: type, recruiter_limit: recLimit, candidate_limit: canLimit },
          admin_email: adminEmail,
          admin_password: adminPass,
          admin_full_name: adminName
        })
      })
      if (res.ok) {
        alert('Tenant Provisioned Successfully')
        setName(''); setDomain(''); setAdminEmail(''); setAdminPass(''); setAdminName('');
      } else {
        const err = await res.json()
        alert(`Error: ${typeof err.detail === 'object' ? JSON.stringify(err.detail) : err.detail}`)
      }
    } catch (err) {
      console.error('Provisioning Error:', err)
      alert(`Network Error: ${err.message}`)
    }
  }

  const inputStyle = {
    padding: '12px 16px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: 14, color: '#1e293b', outline: 'none'
  }

  return (
    <div className="fade-in">
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 48 }}>
        <h3 style={{ fontSize: 20, fontWeight: 900, color: '#1e293b', marginBottom: 40 }}>New OrganizatTRIVEDAl Provisioning</h3>
        <form onSubmit={handleProvision} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1 }}>Infrastructure Configuration</div>
            <input placeholder="Organization Name" value={name} onChange={e=>setName(e.target.value)} style={inputStyle} required />
            <input placeholder="Root Domain (e.g. acme.com)" value={domain} onChange={e=>setDomain(e.target.value)} style={inputStyle} required />
            <select value={type} onChange={e=>{
              setType(e.target.value)
              if (e.target.value === 'educational') setRecLimit(0)
            }} style={inputStyle}>
              <option value="company">Technical Company</option>
              <option value="educational">Educational Organisation</option>
            </select>
            <div style={{ display: 'flex', gap: 16 }}>
              {type === 'company' && (
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 8 }}>RECRUITER LIMIT</label>
                  <input type="number" value={recLimit} onChange={e=>setRecLimit(e.target.value)} style={{ ...inputStyle, width: '100%' }} />
                </div>
              )}
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 8 }}>CANDIDATE LIMIT</label>
                <input type="number" value={canLimit} onChange={e=>setCanLimit(e.target.value)} style={{ ...inputStyle, width: '100%' }} />
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1 }}>Primary Admin Identity</div>
            <input placeholder="Admin Full Name" value={adminName} onChange={e=>setAdminName(e.target.value)} style={inputStyle} required />
            <input type="email" placeholder="Admin Email" value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} style={inputStyle} required />
            <input type="password" placeholder="Auth Password" value={adminPass} onChange={e=>setAdminPass(e.target.value)} style={inputStyle} required />
            <button type="submit" style={{ marginTop: 24, padding: '16px', background: '#1e293b', color: 'white', border: 'none', borderRadius: 8, fontWeight: 800, cursor: 'pointer' }}>ACTIVATE NODE</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Feature definitions (mirrors backend EDU_FEATURES) ──
const EDU_FEATURES = [
  {
    id: 'smart-interview-prep',
    name: 'Smart Interview Prep',
    icon: '🎯',
    description: 'AI-powered interview coaching and adaptive practice sessions for students'
  },
  {
    id: 'secure-interview',
    name: 'Secure Interview',
    icon: '🔒',
    description: 'Proctored and tamper-resistant interview mode for secure campus assessments'
  }
]

// ── Feature Toggle Modal ──
function FeatureToggleModal({ tenant, token, onClose }) {
  const [featureStates, setFeatureStates] = useState({})
  const [featureLoading, setFeatureLoading] = useState({})
  const [loadingInit, setLoadingInit] = useState(true)
  const [toast, setToast] = useState(null) // { type: 'success'|'error', message: string }

  const apiBase = `http://${window.location.hostname}:5000`

  useEffect(() => {
    // Load current feature states for THIS specific tenant
    fetch(`${apiBase}/api/v1/billing/tenants/${tenant.id}/features`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setFeatureStates(data.features || {})
      setLoadingInit(false)
    })
    .catch(() => {
      setFeatureStates({})
      setLoadingInit(false)
    })
  }, [tenant.id, token, apiBase])

  const handleToggle = async (featureId, newValue) => {
    setFeatureLoading(prev => ({ ...prev, [featureId]: true }))
    setToast(null)
    try {
      const res = await fetch(`${apiBase}/api/v1/billing/tenants/${tenant.id}/features/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ feature_id: featureId, active: newValue })
      })
      const data = await res.json()
      if (res.ok) {
        setFeatureStates(prev => ({ ...prev, [featureId]: newValue }))
        setToast({ type: 'success', message: data.message })
      } else {
        setToast({ type: 'error', message: data.detail || 'Toggle failed.' })
      }
    } catch (err) {
      setToast({ type: 'error', message: `Network error: ${err.message}` })
    } finally {
      setFeatureLoading(prev => ({ ...prev, [featureId]: false }))
    }
  }

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)',
          backdropFilter: 'blur(6px)', zIndex: 1000, display: 'flex',
          alignItems: 'center', justifyContent: 'center'
        }}
      >
        {/* Modal Card — stop click propagation */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            background: 'white', borderRadius: 20, width: 480,
            boxShadow: '0 32px 80px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.05)',
            overflow: 'hidden', animation: 'slideUp 0.25s cubic-bezier(0.34,1.56,0.64,1)'
          }}
        >
          {/* Modal Header */}
          <div style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            padding: '28px 32px 24px 32px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 6 }}>
                  Educational Feature Control
                </div>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: 'white', letterSpacing: -0.5 }}>
                  {tenant.name}
                </h3>
                <div style={{ marginTop: 6, fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>
                  {tenant.domain} · Features are scoped exclusively to this institute
                </div>
              </div>
              <button
                onClick={onClose}
                style={{
                  width: 34, height: 34, borderRadius: '50%', border: 'none',
                  background: 'rgba(255,255,255,0.1)', color: '#94a3b8',
                  fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => { e.target.style.background = 'rgba(255,255,255,0.2)'; e.target.style.color = 'white'; }}
                onMouseLeave={e => { e.target.style.background = 'rgba(255,255,255,0.1)'; e.target.style.color = '#94a3b8'; }}
              >✕</button>
            </div>
          </div>

          {/* Modal Body */}
          <div style={{ padding: '28px 32px 32px 32px' }}>

            {/* Toast */}
            {toast && (
              <div style={{
                marginBottom: 20, padding: '12px 16px', borderRadius: 10,
                background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2',
                border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
                color: toast.type === 'success' ? '#15803d' : '#dc2626',
                fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8
              }}>
                <span>{toast.type === 'success' ? '✅' : '❌'}</span>
                {toast.message}
              </div>
            )}

            {loadingInit ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8', fontWeight: 700, fontSize: 13 }}>
                <div style={{ fontSize: 24, marginBottom: 12, animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</div>
                <div>Loading feature states...</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {EDU_FEATURES.map(feat => {
                  const isOn = featureStates[feat.id] === true
                  const isLoading = featureLoading[feat.id] === true
                  return (
                    <div
                      key={feat.id}
                      style={{
                        padding: '20px 24px', borderRadius: 14,
                        border: `1.5px solid ${isOn ? '#bfdbfe' : '#e2e8f0'}`,
                        background: isOn ? '#eff6ff' : '#fafafa',
                        transition: 'all 0.3s ease', display: 'flex', alignItems: 'center', gap: 16
                      }}
                    >
                      {/* Feature Icon */}
                      <div style={{
                        width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                        background: isOn ? 'linear-gradient(135deg, #3b82f6, #1d4ed8)' : '#e2e8f0',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 20, transition: 'all 0.3s ease',
                        boxShadow: isOn ? '0 4px 12px rgba(59,130,246,0.3)' : 'none'
                      }}>
                        {feat.icon}
                      </div>

                      {/* Feature Info */}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: 14, color: '#1e293b', marginBottom: 4 }}>
                          {feat.name}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>
                          {feat.description}
                        </div>
                      </div>

                      {/* Toggle Switch */}
                      <div
                        onClick={() => !isLoading && handleToggle(feat.id, !isOn)}
                        style={{
                          width: 52, height: 28, borderRadius: 14, flexShrink: 0,
                          background: isLoading ? '#e2e8f0' : isOn ? '#3b82f6' : '#cbd5e1',
                          position: 'relative', cursor: isLoading ? 'wait' : 'pointer',
                          transition: 'background 0.3s ease',
                          boxShadow: isOn && !isLoading ? '0 0 0 3px rgba(59,130,246,0.2)' : 'none'
                        }}
                      >
                        {isLoading ? (
                          // Spinner inside toggle
                          <div style={{
                            position: 'absolute', top: '50%', left: '50%',
                            transform: 'translate(-50%,-50%)',
                            width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)',
                            borderTop: '2px solid white', borderRadius: '50%',
                            animation: 'spin 0.7s linear infinite'
                          }} />
                        ) : (
                          // Thumb
                          <div style={{
                            position: 'absolute', top: 3,
                            left: isOn ? 26 : 3,
                            width: 22, height: 22, borderRadius: '50%',
                            background: 'white',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                            transition: 'left 0.25s cubic-bezier(0.34,1.56,0.64,1)'
                          }} />
                        )}
                      </div>

                      {/* ON/OFF Label */}
                      <div style={{
                        width: 32, fontSize: 10, fontWeight: 900, letterSpacing: 1,
                        color: isOn ? '#3b82f6' : '#94a3b8', textAlign: 'right',
                        transition: 'color 0.3s'
                      }}>
                        {isLoading ? '...' : isOn ? 'ON' : 'OFF'}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Footer note */}
            <div style={{ marginTop: 20, padding: '12px 16px', background: '#f8fafc', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12 }}>🏛️</span>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                Changes apply instantly to <b>all students</b> of <b>{tenant.name}</b> only. Other institutes are unaffected.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Keyframe styles */}
      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0)   scale(1); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  )
}

function GlobalCMSView() {
  const [tenants, setTenants] = useState([])
  const [selectedTenant, setSelectedTenant] = useState(null)
  const [tenantUsers, setTenantUsers] = useState([])
  const [showFeatureModal, setShowFeatureModal] = useState(false)
  const { token } = useAuth()

  useEffect(() => {
    fetch(`${API_BASE}/api/v1/billing/tenants`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(setTenants)
    .catch(console.error)
  }, [token])

  const handleSelectTenant = (t) => {
    setSelectedTenant(t)
    setShowFeatureModal(false) // close modal when switching tenants
    fetch(`${API_BASE}/api/v1/auth/users?tenant_id=${t.id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(setTenantUsers)
    .catch(console.error)
  }

  const companies = tenants.filter(t => t.tenant_type === 'company')
  const educations = tenants.filter(t => t.tenant_type === 'educational')
  const isEducational = selectedTenant?.tenant_type === 'educational'

  return (
    <>
      {/* Feature Modal Portal */}
      {showFeatureModal && selectedTenant && (
        <FeatureToggleModal
          tenant={selectedTenant}
          token={token}
          onClose={() => setShowFeatureModal(false)}
        />
      )}

      <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: 32 }}>
        {/* Left Sidebar — Tenant List */}
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 24, height: '70vh', overflowY: 'auto' }}>
          <h4 style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 16 }}>Technical Ecosystem</h4>
          {companies.map(t => (
            <div key={t.id} onClick={() => handleSelectTenant(t)} style={{
              padding: '12px 16px', borderRadius: 8, cursor: 'pointer', marginBottom: 4,
              background: selectedTenant?.id === t.id ? '#f1f5f9' : 'transparent', transition: 'background 0.15s'
            }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#1e293b' }}>{t.name}</div>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>{t.domain}</div>
            </div>
          ))}

          <h4 style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', margin: '32px 0 16px 0' }}>Educational Ecosystem</h4>
          {educations.map(t => (
            <div key={t.id} onClick={() => handleSelectTenant(t)} style={{
              padding: '12px 16px', borderRadius: 8, cursor: 'pointer', marginBottom: 4,
              background: selectedTenant?.id === t.id ? '#eff6ff' : 'transparent',
              border: selectedTenant?.id === t.id ? '1px solid #bfdbfe' : '1px solid transparent',
              transition: 'all 0.15s'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#1e293b' }}>{t.name}</div>
                <span style={{ fontSize: 9, fontWeight: 800, background: '#dbeafe', color: '#2563eb', padding: '2px 6px', borderRadius: 4 }}>EDU</span>
              </div>
              <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{t.domain}</div>
            </div>
          ))}
        </div>

        {/* Right — Tenant Detail */}
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 40 }}>
          {selectedTenant ? (
            <div className="fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40 }}>
                <div>
                  <h2 style={{ fontSize: 24, fontWeight: 900, margin: 0 }}>{selectedTenant.name}</h2>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginTop: 4 }}>
                    ROSTER DEPTH: {tenantUsers.length} ACCOUNTS
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{
                    fontSize: 10, fontWeight: 800, padding: '6px 12px', borderRadius: 6,
                    background: isEducational ? '#dbeafe' : '#f1f5f9',
                    color: isEducational ? '#2563eb' : '#64748b'
                  }}>
                    {selectedTenant.tenant_type.toUpperCase()}
                  </span>
                  {/* Manage Features button — only for Educational tenants */}
                  {isEducational && (
                    <button
                      onClick={() => setShowFeatureModal(true)}
                      style={{
                        padding: '8px 18px', borderRadius: 10, border: 'none',
                        background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                        color: 'white', fontWeight: 800, fontSize: 12, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: 7,
                        boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      ⚙ Manage Features
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
                {tenantUsers.map(u => (
                  <div key={u.id} style={{ padding: 20, border: '1px solid #f1f5f9', borderRadius: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14 }}>{u.full_name}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{u.email} · {u.role.toUpperCase()}</div>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#1e293b' }}>{u.credits} CR</div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {u.active_features?.map(f => (
                        <span key={f} style={{
                          fontSize: 9, fontWeight: 800, padding: '4px 8px', borderRadius: 4,
                          background: f === 'smart-interview-prep' ? '#eff6ff' : f === 'secure-interview' ? '#f0fdf4' : '#f8fafc',
                          color: f === 'smart-interview-prep' ? '#2563eb' : f === 'secure-interview' ? '#16a34a' : '#64748b',
                          border: `1px solid ${f === 'smart-interview-prep' ? '#bfdbfe' : f === 'secure-interview' ? '#bbf7d0' : '#e2e8f0'}`
                        }}>
                          {f === 'smart-interview-prep' ? '🎯 ' : f === 'secure-interview' ? '🔒 ' : ''}{f.toUpperCase()}
                        </span>
                      ))}
                      {(!u.active_features || u.active_features.length === 0) && (
                        <span style={{ fontSize: 9, color: '#cbd5e1' }}>NO ACTIVE MODULES</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1', fontWeight: 800, fontSize: 14 }}>
              SELECT AN ORGANIZATION TO EXPLORE INTELLIGENCE USAGE
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default function AdminConsole() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const handleTabChange = (e) => setActiveTab(e.detail)
    window.addEventListener('changeTab', handleTabChange)
    return () => window.removeEventListener('changeTab', handleTabChange)
  }, [])

  useEffect(() => {
    console.log("Superadmin Guard Check:", { user, loading })
    if (loading) return
    if (!user || !user.is_superuser) {
      console.warn("Unauthorized Access Attempt - Redirecting to /admin")
      navigate('/admin')
    }
  }, [user, loading, navigate])

  if (loading) return null

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardView />
      case 'list': return <TenantListView />
      case 'tenants': return <TenantProvisioningHub />
      case 'cms': return <GlobalCMSView />
      default: return <DashboardView />
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#1e293b', fontFamily: 'Inter', padding: '0 0 100px 0' }}>
      {/* Top Navbar */}
      <nav style={{ background: 'white', borderBottom: '1px solid #e2e8f0', padding: '0 40px', height: 80, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 60, position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
          <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: -1, color: '#0f172a' }}>TRIVEDA <span style={{ fontWeight: 400, color: '#94a3b8' }}>PLATFORM</span></div>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { id: 'dashboard', label: 'Health' },
              { id: 'list', label: 'Tenants' },
              { id: 'tenants', label: 'Provision' },
              { id: 'cms', label: 'Feature CMS' }
            ].map(tab => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{ 
                  padding: '8px 16px', borderRadius: 8, border: 'none', 
                  background: activeTab === tab.id ? '#f1f5f9' : 'transparent',
                  color: activeTab === tab.id ? '#1e293b' : '#64748b',
                  fontWeight: 700, fontSize: 13, cursor: 'pointer'
                }}
              >{tab.label}</button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>{user?.full_name}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8' }}>SYSTEM SUPERADMIN</div>
          </div>
          <button 
            onClick={logout}
            style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: '#64748b', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
          >Logout</button>
        </div>
      </nav>

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 40px' }}>
        <div style={{ marginBottom: 40 }}>
          <h1 style={{ fontSize: 32, fontWeight: 900, margin: 0, letterSpacing: -1 }}>Global Control Center</h1>
          <p style={{ color: '#64748b', marginTop: 8, fontSize: 16 }}>Manage organizatTRIVEDAl nodes and platform infrastructure.</p>
        </div>
        {renderContent()}
      </div>
    </div>
  )
}
