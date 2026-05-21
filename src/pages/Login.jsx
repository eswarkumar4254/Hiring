import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authService } from '../services/api'
import { useAuth } from '../context/AuthContext'

const API = `http://${window.location.hostname}:5000`

export default function Login() {
  const [hovered, setHovered] = useState(null)
  const [selected, setSelected] = useState(null)
  const [authMode, setAuthMode] = useState('signin')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { login } = useAuth()

  const handleAuth = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const formData = new FormData(e.target)
    const email = formData.get('email') || ''
    const password = formData.get('password') || ''
    const fullName = formData.get('fullName') || ''

    try {
      let res
      if (selected === 'candidate' && authMode === 'signup') {
        res = await authService.signup({ full_name: fullName, email, password, role: 'candidate' })
      } else {
        // FastAPI OAuth2 uses form-data style for login usually, but my endpoint handles JSON if configured
        // In my auth.py, I used OAuth2PasswordRequestForm which expects x-www-form-urlencoded
        const params = new URLSearchParams();
        params.append('username', email);
        params.append('password', password);
        
        const loginRes = await fetch(`http://${window.location.hostname}:5000/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: params
        });
        
        if (!loginRes.ok) throw new Error('Invalid credentials');
        const data = await loginRes.json();
        
        if (!data.user) {
          throw new Error('Authentication successful, but user profile could not be retrieved.');
        }

        // Hydrate AuthContext (sets React state + localStorage atomically)
        // This is critical — App.jsx's must_reset_password guard reads from context,
        // not localStorage, so we MUST call login() here.
        login(data.user, data.access_token);
        localStorage.setItem('triveda_role', data.user.role || selected);

        // Candidates with must_reset_password=true are handled by App.jsx guard
        // which redirects to /reset-password automatically.
        // For all other roles, navigate directly.
        if (data.user.must_reset_password && data.user.role === 'candidate') {
          navigate('/reset-password', { replace: true });
        } else {
          navigate(`/${data.user.role || selected}`, { replace: true });
        }
        return;
      }

      const data = res.data;
      // ... handle signup success
      setAuthMode('signin');
      setLoading(false);
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.detail || 'Authentication failed. Please check your credentials.')
      setLoading(false)
    }
  }

  if (selected) {
    return (
      <div className="fade-in" style={{ minHeight: '100vh', display: 'flex', background: '#fff' }}>
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', inset: 0,
            background: selected === 'recruiter'
              ? 'url(https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&q=80&w=2000) center/cover'
              : 'url(https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=2000) center/cover',
            transition: 'transform 0.8s cubic-bezier(0.16, 1, 0.3, 1)'
          }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(2, 6, 23, 0.95), rgba(2, 6, 23, 0.4))' }} />
          <div style={{ position: 'relative', zIndex: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80, color: '#fff' }}>
            <div style={{ fontSize: 56, fontWeight: 900, lineHeight: 1.1, maxWidth: 500, letterSpacing: '-0.04em', textShadow: '0 4px 12px rgba(0,0,0,0.8)' }}>
              {selected === 'recruiter' ? 'Scale your vision with AI.' : 'Find your place in the future.'}
            </div>
            <p style={{ marginTop: 24, color: '#fff', fontSize: 20, maxWidth: 400, fontWeight: 500, textShadow: '0 2px 4px rgba(0,0,0,0.5)', opacity: 0.9 }}>Access the TRIVEDA secure portal.</p>
            {selected === 'recruiter' && (
              <div style={{ marginTop: 40, padding: '24px', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', borderRadius: 16, border: '1px solid rgba(255,255,255,0.2)', maxWidth: 360 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8', letterSpacing: 2, marginBottom: 8, textTransform: 'uppercase' }}>System Access</div>
                <div style={{ fontSize: 14, color: '#fff', fontWeight: 600 }}>Email: <span style={{ color: '#38bdf8' }}>recruiter@TRIVEDA.ai</span></div>
                <div style={{ fontSize: 14, color: '#fff', fontWeight: 600, marginTop: 4 }}>Password: <span style={{ color: '#38bdf8' }}>password</span></div>
              </div>
            )}
            {selected === 'candidate' && (
              <div style={{ marginTop: 40, padding: '24px', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', borderRadius: 16, border: '1px solid rgba(255,255,255,0.2)', maxWidth: 360 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#10b981', letterSpacing: 2, marginBottom: 8, textTransform: 'uppercase' }}>System Access</div>
                <div style={{ fontSize: 14, color: '#fff', fontWeight: 600 }}>Email: <span style={{ color: '#10b981' }}>candidate@TRIVEDA.ai</span></div>
                <div style={{ fontSize: 14, color: '#fff', fontWeight: 600, marginTop: 4 }}>Password: <span style={{ color: '#10b981' }}>password</span></div>
              </div>
            )}
          </div>
        </div>

        <div style={{ width: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 80, background: '#fff' }}>
          <div style={{ width: '100%', maxWidth: 400 }}>
            <button onClick={() => { setSelected(null); setError('') }} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 13, fontWeight: 800, cursor: 'pointer', marginBottom: 48, display: 'flex', alignItems: 'center', gap: 8 }}>
              ← BACK TO SELECTION
            </button>
            <div style={{ marginBottom: 40 }}>
              <h2 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a' }}>{authMode === 'signin' ? 'Sign In' : 'Join Platform'}</h2>
              <p style={{ color: '#64748b', fontSize: 15, marginTop: 8 }}>Authorized Access for {selected.charAt(0).toUpperCase() + selected.slice(1)}s</p>
            </div>

            {selected === 'candidate' && (
              <div style={{ display: 'flex', background: '#f1f5f9', padding: 4, borderRadius: 12, marginBottom: 32 }}>
                <button onClick={() => { setAuthMode('signin'); setError('') }} style={{ flex: 1, padding: 10, border: 'none', borderRadius: 8, background: authMode === 'signin' ? '#fff' : 'transparent', fontWeight: 800, fontSize: 12, color: '#0f172a', cursor: 'pointer' }}>SIGN IN</button>
                <button onClick={() => { setAuthMode('signup'); setError('') }} style={{ flex: 1, padding: 10, border: 'none', borderRadius: 8, background: authMode === 'signup' ? '#fff' : 'transparent', fontWeight: 800, fontSize: 12, color: '#0f172a', cursor: 'pointer' }}>SIGN UP</button>
              </div>
            )}

            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 16px', marginBottom: 20, fontSize: 13, color: '#dc2626', fontWeight: 600 }}>
                ⚠ {error}
              </div>
            )}

            <form onSubmit={handleAuth}>
              {authMode === 'signup' && (
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 900, color: '#0f172a', marginBottom: 8, textTransform: 'uppercase' }}>Full Name</label>
                  <input name="fullName" className="input" placeholder="Enter your name" required />
                </div>
              )}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 900, color: '#0f172a', marginBottom: 8, textTransform: 'uppercase' }}>Work Email</label>
                <input name="email" className="input" type="email" placeholder="name@company.com" required />
              </div>
              <div style={{ marginBottom: 32 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 900, color: '#0f172a', marginBottom: 8, textTransform: 'uppercase' }}>Password</label>
                <input name="password" className="input" type="password" placeholder="••••••••••••" required />
              </div>
              <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', padding: 16, background: '#0f172a', fontSize: 14, fontWeight: 800 }}>
                {loading ? '⏳ Authenticating...' : authMode === 'signin' ? 'AUTHORIZE ACCESS' : 'CREATE ACCOUNT'}
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100vh', display: 'flex', overflow: 'hidden', background: '#000' }}>
      {/* Recruiter Side */}
      <div
        onMouseEnter={() => setHovered('recruiter')}
        onMouseLeave={() => setHovered(null)}
        onClick={() => setSelected('recruiter')}
        style={{
          flex: hovered === 'recruiter' ? 1.5 : (hovered === 'candidate' ? 0.5 : 1),
          position: 'relative', cursor: 'pointer', transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
          overflow: 'hidden'
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: 'url(https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&q=80&w=2000) center/cover', transform: hovered === 'recruiter' ? 'scale(1.05)' : 'scale(1)', transition: 'transform 2s ease-out' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(2, 6, 23, 0.9) 0%, rgba(2, 6, 23, 0.2) 100%)', transition: '0.4s' }} />
        <div style={{ position: 'relative', zIndex: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px', color: '#fff' }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#38bdf8', letterSpacing: 4, textTransform: 'uppercase', marginBottom: 24 }}>01 / RECRUITER</div>
          <h2 style={{ fontSize: 72, fontWeight: 900, marginBottom: 16, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,0.9)' }}>Recruiter</h2>
          <p style={{ fontSize: 20, color: '#fff', maxWidth: 450, lineHeight: 1.6, fontWeight: 500, opacity: 0.95 }}>Scale your hiring velocity with global node synchronization and AI proctoring.</p>
          <div style={{ marginTop: 48, display: 'flex', alignItems: 'center', gap: 12, fontWeight: 900, fontSize: 14, letterSpacing: 1, color: '#fff' }}>
            ENTER RECRUITER PORTAL <span>→</span>
          </div>
        </div>
      </div>

      {/* Candidate Side */}
      <div
        onMouseEnter={() => setHovered('candidate')}
        onMouseLeave={() => setHovered(null)}
        onClick={() => setSelected('candidate')}
        style={{
          flex: hovered === 'candidate' ? 1.5 : (hovered === 'recruiter' ? 0.5 : 1),
          position: 'relative', cursor: 'pointer', transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
          overflow: 'hidden', borderLeft: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: 'url(https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=2000) center/cover', transform: hovered === 'candidate' ? 'scale(1.05)' : 'scale(1)', transition: 'transform 2s ease-out' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to left, rgba(2, 6, 23, 0.9) 0%, rgba(2, 6, 23, 0.2) 100%)', transition: '0.4s' }} />
        <div style={{ position: 'relative', zIndex: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px', color: '#fff', textAlign: 'right', alignItems: 'flex-end' }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#10b981', letterSpacing: 4, textTransform: 'uppercase', marginBottom: 24 }}>02 / CANDIDATE</div>
          <h2 style={{ fontSize: 72, fontWeight: 900, marginBottom: 16, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,0.9)' }}>Candidate</h2>
          <p style={{ fontSize: 20, color: '#fff', maxWidth: 450, lineHeight: 1.6, fontWeight: 500, opacity: 0.95 }}>Elevate your professional trajectory with high-dimensional matching.</p>
          <div style={{ marginTop: 48, display: 'flex', alignItems: 'center', gap: 12, fontWeight: 900, fontSize: 14, letterSpacing: 1, color: '#fff' }}>
            <span>←</span> ENTER CANDIDATE PORTAL
          </div>
        </div>
      </div>
    </div>
  )
}
