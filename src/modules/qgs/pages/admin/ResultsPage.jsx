import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import qgsService from '../../services/qgsService'

export default function ResultsPage() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadResults()
  }, [code])

  const loadResults = async () => {
    setLoading(true)
    try {
      const res = await qgsService.getExamResults(code)
      setData(res.data || res)
    } catch (err) {
      alert("Failed to load results")
    } finally {
      setLoading(false)
    }
  }

  const theme = {
    bg: '#f8fafc',
    card: '#ffffff',
    primary: '#4f46e5',
    text: '#0f172a',
    textMuted: '#64748b',
    border: '#e2e8f0',
    accent: '#f1f5f9'
  }

  if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Results...</div>
  if (!data) return <div style={{ padding: '40px', textAlign: 'center' }}>No data found for this exam.</div>

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, padding: '40px' }}>
      <header style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <button onClick={()=>navigate('/admin/qgs/exams')} style={{ background: 'none', border: 'none', color: theme.primary, cursor: 'pointer', fontWeight: 600, marginBottom: '12px', padding: 0 }}>← Back to Exams</button>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: theme.text, margin: 0 }}>{data.exam_title}</h1>
          <p style={{ color: theme.textMuted }}>Exam Results for Code: <strong>{data.exam_code}</strong></p>
        </div>
        <button onClick={loadResults} style={SecondaryButtonStyle(theme)}>↺ Refresh Data</button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '40px' }}>
        <StatCard label="Total Attempts" value={data.results.length} theme={theme} />
        <StatCard label="Average Score" value={data.results.length > 0 ? (data.results.reduce((acc, r) => acc + r.percentage, 0) / data.results.length).toFixed(1) + '%' : '0%'} theme={theme} />
        <StatCard label="Pass Rate" value={data.results.length > 0 ? (data.results.filter(r => r.percentage >= 40).length / data.results.length * 100).toFixed(0) + '%' : '0%'} theme={theme} />
      </div>

      <div style={{ background: theme.card, borderRadius: '16px', border: `1px solid ${theme.border}`, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: theme.accent }}>
            <tr style={{ textAlign: 'left' }}>
              <th style={ThStyle(theme)}>Candidate</th>
              <th style={ThStyle(theme)}>Status</th>
              <th style={ThStyle(theme)}>Score</th>
              <th style={ThStyle(theme)}>Percentage</th>
              <th style={ThStyle(theme)}>Completed At</th>
            </tr>
          </thead>
          <tbody>
            {data.results.length === 0 ? (
              <tr><td colSpan="5" style={{ padding: '40px', textAlign: 'center', color: theme.textMuted }}>No attempts yet.</td></tr>
            ) : data.results.map((r, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${theme.border}` }}>
                <td style={TdStyle}>
                  <div style={{ fontWeight: 600 }}>{r.candidate_name}</div>
                  <div style={{ fontSize: '12px', color: theme.textMuted }}>{r.candidate_email}</div>
                </td>
                <td style={TdStyle}>
                  <span style={{ 
                    padding: '4px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: 700, 
                    background: r.status === 'completed' ? '#dcfce7' : '#fef9c3', 
                    color: r.status === 'completed' ? '#166534' : '#854d0e' 
                  }}>
                    {r.status.toUpperCase()}
                  </span>
                </td>
                <td style={TdStyle}>{r.score} / {r.total}</td>
                <td style={TdStyle}><span style={{ fontWeight: 700 }}>{r.percentage.toFixed(1)}%</span></td>
                <td style={TdStyle}>{r.ended_at ? new Date(r.ended_at).toLocaleString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function StatCard({ label, value, theme }) {
  return (
    <div style={{ background: theme.card, padding: '24px', borderRadius: '16px', border: `1px solid ${theme.border}` }}>
      <p style={{ fontSize: '11px', fontWeight: 800, color: theme.textMuted, textTransform: 'uppercase', marginBottom: '8px' }}>{label}</p>
      <p style={{ fontSize: '28px', fontWeight: 800, color: theme.text, margin: 0 }}>{value}</p>
    </div>
  )
}

const ThStyle = (t) => ({ padding: '16px 24px', fontSize: '11px', color: t.textMuted, textTransform: 'uppercase', fontWeight: 800 })
const TdStyle = { padding: '16px 24px', fontSize: '14px' }
const SecondaryButtonStyle = (t) => ({ padding: '10px 20px', borderRadius: '10px', background: 'white', border: `1px solid ${t.border}`, color: t.text, fontWeight: 600, cursor: 'pointer', fontSize: '13px' })
