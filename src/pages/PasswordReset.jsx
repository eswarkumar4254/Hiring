import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function PasswordReset() {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { user, token, login } = useAuth()
  const navigate = useNavigate()

  const apiBase = `http://${window.location.hostname}:5000`

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      return setError('Passwords do not match')
    }
    if (newPassword.length < 8) {
      return setError('Password must be at least 8 characters')
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch(`${apiBase}/api/v1/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ new_password: newPassword })
      })

      if (res.ok) {
        // Update user state to reflect reset
        const updatedUser = { ...user, must_reset_password: false }
        login(updatedUser, token)
        alert('Password updated successfully!')
        
        // Redirect based on role
        if (user.role === 'admin') navigate('/admin/dashboard')
        else if (user.role === 'recruiter') navigate('/recruiter')
        else navigate('/candidate')
      } else {
        const data = await res.json()
        setError(data.detail || 'Failed to update password')
      }
    } catch (err) {
      setError('Connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#0f172a', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      padding: 20,
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      <div style={{
        width: '100%',
        maxWidth: 450,
        background: 'rgba(30, 41, 59, 0.7)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 24,
        padding: 40,
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h2 style={{ color: 'white', fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Secure Your Account</h2>
          <p style={{ color: '#94a3b8', fontSize: 14 }}>
            Since this is your first login, please set a new secure password.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {error && (
            <div style={{ 
              padding: '12px 16px', 
              background: 'rgba(239, 68, 68, 0.1)', 
              border: '1px solid rgba(239, 68, 68, 0.2)', 
              borderRadius: 12, 
              color: '#f87171', 
              fontSize: 13,
              textAlign: 'center'
            }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ color: '#cbd5e1', fontSize: 12, fontWeight: 600, marginLeft: 4 }}>New Password</label>
            <input 
              type="password"
              placeholder="Min 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              style={{
                background: 'rgba(15, 23, 42, 0.5)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12,
                padding: '14px 16px',
                color: 'white',
                fontSize: 14,
                outline: 'none',
                transition: 'all 0.2s'
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ color: '#cbd5e1', fontSize: 12, fontWeight: 600, marginLeft: 4 }}>Confirm Password</label>
            <input 
              type="password"
              placeholder="Repeat new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              style={{
                background: 'rgba(15, 23, 42, 0.5)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12,
                padding: '14px 16px',
                color: 'white',
                fontSize: 14,
                outline: 'none',
                transition: 'all 0.2s'
              }}
            />
          </div>

          <button 
            type="submit"
            disabled={loading}
            style={{
              marginTop: 10,
              padding: 16,
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              color: 'white',
              border: 'none',
              borderRadius: 12,
              fontSize: 15,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'transform 0.2s, opacity 0.2s',
              opacity: loading ? 0.7 : 1,
              boxShadow: '0 10px 15px -3px rgba(37, 99, 235, 0.3)'
            }}
          >
            {loading ? 'UPDATING...' : 'UPDATE & CONTINUE'}
          </button>
        </form>
      </div>
    </div>
  )
}
