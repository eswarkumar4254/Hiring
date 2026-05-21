import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/api'

export default function ProfileDashboard() {
  const { user, setUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [showCamera, setShowCamera] = useState(false)
  const fileInputRef = useRef(null)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [stream, setStream] = useState(null)
  const [imageError, setImageError] = useState(false)

  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  })

  useEffect(() => {
    if (showCamera && stream && videoRef.current) {
      videoRef.current.srcObject = stream
    }
  }, [showCamera, stream])

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
      }
    }
  }, [stream])

  useEffect(() => {
    setImageError(false)
  }, [user?.profile_pic_url])

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true })
      setStream(mediaStream)
      setShowCamera(true)
    } catch (err) {
      console.error("Camera access error:", err);
      setError(`Camera access error: ${err.message || 'Check permissions or use HTTPS'}`)
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
      setStream(null)
    }
    setShowCamera(false)
  }

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return
    setLoading(true)

    const canvas = canvasRef.current
    const video = videoRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)

    canvas.toBlob(async (blob) => {
      if (!blob) {
        setLoading(false)
        return
      }
      const file = new File([blob], 'camera_photo.jpg', { type: 'image/jpeg' })
      try {
        await uploadFile(file)
        stopCamera()
      } catch (err) {
        console.error("Upload error in capturePhoto:", err)
      } finally {
        setLoading(false)
      }
    }, 'image/jpeg', 0.9)
  }

  const uploadFile = async (file) => {
    setLoading(true)
    setError('')
    setSuccess('')

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await authService.uploadProfilePic(formData)
      const newUrl = response.data.url
      
      const updatedUser = { ...user, profile_pic_url: newUrl }
      if (setUser) {
        setUser(updatedUser)
        localStorage.setItem('triveda_user', JSON.stringify(updatedUser))
        setSuccess('Profile picture updated successfully')
      } else {
        console.error("setUser is not available in useAuth")
        setError('Global state update failed, please refresh')
      }
    } catch (err) {
      console.error("Upload file error:", err)
      setError(err.response?.data?.detail || 'Failed to upload profile picture')
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    if (passwordData.new_password !== passwordData.confirm_password) {
      setError('New passwords do not match')
      setLoading(false)
      return
    }

    try {
      await authService.changePassword(passwordData)
      setSuccess('Password updated successfully')
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update password')
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) uploadFile(file)
  }

  const userInitials = user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?'

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 20px' }}>
      <div style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-900)', marginBottom: 8 }}>professional Identity</h1>
        <p style={{ color: 'var(--text-500)', fontWeight: 600 }}>Manage your personal information and security settings.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 40 }}>
        {/* Profile Pic Section */}
        <div style={{ textAlign: 'center' }}>
          {!showCamera ? (
            <div 
              className="avatar avatar-xl"
              style={{ 
                background: 'var(--bg-hover)', 
                margin: '0 auto 24px',
                border: '4px solid white',
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                cursor: 'pointer'
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              {user?.profile_pic_url && !imageError ? (
                <img 
                  src={user.profile_pic_url} 
                  alt="Profile" 
                  onError={() => setImageError(true)}
                />
              ) : (
                userInitials
              )}
              <div style={{ 
                position: 'absolute', 
                bottom: 0, 
                left: 0, 
                right: 0, 
                background: 'rgba(0,0,0,0.5)', 
                color: 'white', 
                fontSize: 10, 
                padding: '4px 0',
                opacity: 0,
                transition: 'opacity 0.2s'
              }} className="upload-overlay">
                UPLOAD
              </div>
            </div>
          ) : (
            <div className="avatar avatar-xl" style={{ margin: '0 auto 24px', border: '4px solid var(--accent)' }}>
              <video ref={videoRef} autoPlay playsInline style={{ transform: 'scaleX(-1)' }} />
              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>
          )}

          <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            accept="image/*"
            onChange={handleFileChange}
          />
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {!showCamera ? (
              <>
                <button 
                  className="btn btn-primary" 
                  style={{ fontSize: 13, fontWeight: 700, width: '100%' }}
                  onClick={startCamera}
                >
                  📸 Take Photo
                </button>
                <button 
                  className="btn btn-ghost" 
                  style={{ fontSize: 13, fontWeight: 700, width: '100%' }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                >
                  📁 Upload File
                </button>
              </>
            ) : (
              <>
                <button 
                  className="btn btn-primary" 
                  style={{ fontSize: 13, fontWeight: 700, width: '100%' }}
                  onClick={capturePhoto}
                  disabled={loading}
                >
                  ⚡ Capture & Save
                </button>
                <button 
                  className="btn btn-ghost" 
                  style={{ fontSize: 13, fontWeight: 700, width: '100%' }}
                  onClick={stopCamera}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>

        {/* Info & Password Section */}
        <div>
          <div style={{ marginBottom: 40, padding: 30, background: 'white', borderRadius: 20, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>📝</span> Basic Information
            </h3>
            
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 8 }}>Full Name</label>
              <input 
                type="text" 
                value={user?.full_name || ''} 
                disabled 
                style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border-light)', background: '#f8f9fa', color: '#6c757d', cursor: 'not-allowed' }}
              />
            </div>

            <div style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 8 }}>Email Address</label>
              <input 
                type="email" 
                value={user?.email || ''} 
                disabled 
                style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border-light)', background: '#f8f9fa', color: '#6c757d', cursor: 'not-allowed' }}
              />
            </div>
          </div>

          <div style={{ padding: 30, background: 'white', borderRadius: 20, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>🔐</span> Security & Password
            </h3>

            {error && <div style={{ padding: '12px 16px', background: '#fff5f5', color: '#e03131', borderRadius: 12, fontSize: 14, fontWeight: 700, marginBottom: 20, border: '1px solid #ffa8a8' }}>{error}</div>}
            {success && <div style={{ padding: '12px 16px', background: '#ebfbee', color: '#2f9e44', borderRadius: 12, fontSize: 14, fontWeight: 700, marginBottom: 20, border: '1px solid #b2f2bb' }}>{success}</div>}

            <form onSubmit={handlePasswordChange}>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 8 }}>Current Password</label>
                <input 
                  type="password" 
                  required
                  value={passwordData.current_password}
                  onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })}
                  placeholder="••••••••"
                  style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border-light)', outline: 'none' }}
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 8 }}>New Password</label>
                <input 
                  type="password" 
                  required
                  value={passwordData.new_password}
                  onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                  placeholder="••••••••"
                  style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border-light)', outline: 'none' }}
                />
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--text-400)', textTransform: 'uppercase', marginBottom: 8 }}>Retype New Password</label>
                <input 
                  type="password" 
                  required
                  value={passwordData.confirm_password}
                  onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                  placeholder="••••••••"
                  style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border-light)', outline: 'none' }}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%', height: 48, borderRadius: 12, fontWeight: 800 }}
                disabled={loading}
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
      
      <style>{`
        .upload-overlay:hover { opacity: 1 !important; }
      `}</style>
    </div>
  )
}
