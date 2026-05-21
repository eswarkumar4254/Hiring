import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts'
import { useAuth } from '../../context/AuthContext'
import qgsService from '../../modules/qgs/services/qgsService'

const DEPT_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6']

export default function Reports() {
  const [activeTab, setActiveTab] = useState('overview')
  const [period, setPeriod] = useState('monthly')
  const { user, token, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const apiBase = `http://${window.location.hostname}:5000`

  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (token) {
      qgsService.getAnalytics()
        .then(res => {
          setStats(res.data)
          setLoading(false)
        })
        .catch(err => {
          console.error("Failed to fetch analytics", err)
          setLoading(false)
        })
    }
  }, [token])

  const theme = {
    bg: '#f8fafc',
    card: '#ffffff',
    primary: '#4f46e5',
    text: '#0f172a',
    textMuted: '#64748b',
    border: '#e2e8f0',
    accent: '#f1f5f9'
  }

  // Mock data for display
  const hiringTrend = [
    { month: 'Jan', applications: 400, hired: 24 },
    { month: 'Feb', applications: 300, hired: 13 },
    { month: 'Mar', applications: 600, hired: 45 },
    { month: 'Apr', applications: 800, hired: 56 },
    { month: 'May', applications: 920, hired: 74 },
  ]

  const departmentData = [
    { name: 'Engineering', value: 45 },
    { name: 'Sales', value: 25 },
    { name: 'Marketing', value: 15 },
    { name: 'Product', value: 10 },
    { name: 'HR', value: 5 },
  ]

  if (authLoading) return null

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, padding: '40px' }}>
      <header style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: theme.text, margin: 0 }}>NovaCount Analytics</h1>
          <p style={{ color: theme.textMuted }}>Workforce insights and performance metrics across the organization.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {['weekly', 'monthly', 'quarterly'].map(p => (
            <button key={p} onClick={() => setPeriod(p)} style={{ 
              padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
              background: period === p ? theme.primary : 'white',
              color: period === p ? 'white' : theme.text,
              border: `1px solid ${theme.border}`,
              textTransform: 'capitalize'
            }}>{p}</button>
          ))}
        </div>
      </header>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '40px' }}>
        <KpiCard label="Total Assessments" value={stats?.total_exams || 0} change="Live" theme={theme} />
        <KpiCard label="Total Questions" value={stats?.total_questions || 0} change="Active" theme={theme} />
        <KpiCard label="Participants" value={stats?.total_participants || 0} change="+12%" theme={theme} />
        <KpiCard label="Average Score" value={`${stats?.avg_score || 0}%`} change={`${stats?.pass_rate || 0}% Pass`} theme={theme} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
        {/* Main Chart */}
        <div style={{ background: theme.card, padding: '32px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '24px' }}>Participation Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={stats?.hiring_trend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.border} vertical={false} />
              <XAxis dataKey="month" tick={{ fill: theme.textMuted, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: theme.textMuted, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
              <Area type="monotone" dataKey="count" stroke={theme.primary} fill={theme.primary} fillOpacity={0.1} strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div style={{ background: theme.card, padding: '32px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '24px' }}>By Department</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={departmentData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                {departmentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={DEPT_COLORS[index % DEPT_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ marginTop: '24px' }}>
            {departmentData.map((d, i) => (
              <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
                <span style={{ color: theme.textMuted, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: DEPT_COLORS[i % DEPT_COLORS.length] }} />
                  {d.name}
                </span>
                <span style={{ fontWeight: 700 }}>{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function KpiCard({ label, value, change, theme }) {
  return (
    <div style={{ background: theme.card, padding: '24px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <p style={{ fontSize: '11px', fontWeight: 800, color: theme.textMuted, textTransform: 'uppercase', margin: 0 }}>{label}</p>
        <span style={{ fontSize: '11px', fontWeight: 700, color: '#10b981', background: '#f0fdf4', padding: '2px 8px', borderRadius: '100px' }}>{change}</span>
      </div>
      <p style={{ fontSize: '28px', fontWeight: 800, color: theme.text, margin: 0 }}>{value}</p>
    </div>
  )
}
