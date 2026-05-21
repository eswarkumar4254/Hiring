import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('triveda_user') || 'null'))
  const [token, setToken] = useState(localStorage.getItem('triveda_token') || null)
  const [balance, setBalance] = useState(0)
  const [activeFeatures, setActiveFeatures] = useState([])
  const [loading, setLoading] = useState(true)

  const apiBase = `http://${window.location.hostname}:5000`

  const refreshUserData = async (targetUser = null) => {
    const currentUser = targetUser || user
    if (!currentUser || !currentUser.email) return
    
    try {
      const res = await fetch(`${apiBase}/api/v1/billing/balance/${currentUser.email}`)
      const data = await res.json()
      setBalance(data.credits)
      setActiveFeatures(data.active_features || [])
      
      const updatedUser = { 
        ...currentUser, 
        credits: data.credits, 
        active_features: data.active_features,
        role: data.role,
        is_superuser: data.is_superuser,
        tenant_id: data.tenant_id,
        tenant_type: data.tenant_type,
        must_reset_password: data.must_reset_password !== undefined ? data.must_reset_password : currentUser.must_reset_password
      }
      setUser(updatedUser)
      localStorage.setItem('triveda_user', JSON.stringify(updatedUser))
    } catch (err) {
      console.error('Failed to sync user data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user && user.email) {
      refreshUserData()
    } else {
      setLoading(false)
    }
  }, [])

  const login = (userData, accessToken) => {
    setToken(accessToken)
    localStorage.setItem('triveda_token', accessToken)
    setUser(userData) // Set immediately to prevent guard redirect
    localStorage.setItem('triveda_user', JSON.stringify(userData))
    refreshUserData(userData) 
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    setBalance(0)
    setActiveFeatures([])
    localStorage.removeItem('triveda_user')
    localStorage.removeItem('triveda_token')
  }

  const hasFeature = (featureId) => activeFeatures.includes(featureId)

  return (
    <AuthContext.Provider value={{ 
      user, setUser, token, balance, activeFeatures, loading, 
      login, logout, refreshUserData, hasFeature 
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
