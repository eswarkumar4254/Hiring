import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function BackgroundCanvas() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let animationFrameId
    let particles = []
    let mouse = { x: null, y: null }

    const init = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      particles = []
      const particleCount = 80
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          size: 2
        })
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#e2e8f0'
      ctx.strokeStyle = '#f1f5f9'
      ctx.lineWidth = 1

      particles.forEach((p, i) => {
        p.x += p.vx
        p.y += p.vy

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()

        // Interaction
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j]
          const dx = p.x - p2.x
          const dy = p.y - p2.y
          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist < 150) {
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(p2.x, p2.y)
            ctx.stroke()
          }
        }

        if (mouse.x) {
          const mdx = p.x - mouse.x
          const mdy = p.y - mouse.y
          const mdist = Math.sqrt(mdx * mdx + mdy * mdy)
          if (mdist < 200) {
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(mouse.x, mouse.y)
            ctx.stroke()
          }
        }
      })

      animationFrameId = requestAnimationFrame(draw)
    }

    const handleMouseMove = (e) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
    }

    window.addEventListener('resize', init)
    window.addEventListener('mousemove', handleMouseMove)
    init()
    draw()

    return () => {
      window.removeEventListener('resize', init)
      window.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return <canvas ref={canvasRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
}

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { login } = useAuth()
  const apiBase = `http://${window.location.hostname}:5000`

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const formData = new URLSearchParams()
      formData.append('username', email)
      formData.append('password', password)
      const res = await fetch(`${apiBase}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData
      })
      if (res.ok) {
        const data = await res.json()
        const userRole = (data.user?.role || '').toLowerCase()
        if (userRole === 'admin') {
          login(data.user, data.access_token)
          if (data.user.is_superuser) navigate('/superadmin')
          else navigate('/admin/dashboard')
        } else alert('Unauthorized')
      } else alert('Invalid Credentials')
    } catch (err) {
      console.error('Login Error:', err)
      alert(`Network Error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ffffff', fontFamily: 'Inter', position: 'relative', overflow: 'hidden' }}>
      <BackgroundCanvas />
      
      <div style={{ 
        width: '100%', maxWidth: 440, padding: 48, background: 'rgba(255, 255, 255, 0.95)', 
        backdropFilter: 'blur(10px)', border: '1px solid #e2e8f0', borderRadius: 24, 
        boxShadow: '0 20px 40px rgba(0,0,0,0.05)', position: 'relative', zIndex: 10 
      }}>
        <div style={{ textAlign: 'center', marginBottom: 50 }}>
          <div style={{ width: 60, height: 60, background: '#1e293b', borderRadius: 12, margin: '0 auto 20px auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 28, fontWeight: 900 }}>I</div>
          <h1 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', margin: 0 }}>Administrative Portal</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 8 }}>Enter your credentials to access the TRIVEDA cluster</p>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div>
            <label style={{ fontSize: 10, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 10 }}>EMAIL ADDRESS</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} style={{ width: '100%', padding: '14px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: 14, outline: 'none' }} placeholder="admin@TRIVEDA.core" required />
          </div>
          <div>
            <label style={{ fontSize: 10, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 10 }}>SECURITY KEY</label>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} style={{ width: '100%', padding: '14px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: 14, outline: 'none' }} placeholder="••••••••" required />
          </div>
          <button type="submit" disabled={loading} style={{ width: '100%', padding: '16px', background: '#1e293b', color: 'white', border: 'none', borderRadius: 10, fontWeight: 800, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 10 }}>
            {loading ? 'AUTHENTICATING...' : 'SIGN IN TO TERMINAL'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 40, borderTop: '1px solid #f1f5f9', paddingTop: 24 }}>
          <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, letterSpacing: 1 }}>SECURE HANDSHAKE NODE: PC-01</div>
        </div>
      </div>
    </div>
  )
}
