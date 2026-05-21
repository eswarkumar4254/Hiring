import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import qgsService from "../../services/qgsService";

export default function ExamsPage() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const r = await qgsService.listExams();
      setExams(r.data || r);
    } catch (err) {
      alert("Failed to load exams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const terminate = async (code) => {
    if (!confirm(`Terminate exam ${code}? This cannot be undone.`)) return;
    try {
      await qgsService.terminateExam(code);
      alert(`Exam ${code} terminated`);
      load();
    } catch (e) {
      alert("Failed to terminate exam");
    }
  };

  const theme = {
    bg: '#f8fafc',
    card: '#ffffff',
    primary: '#4f46e5',
    text: '#0f172a',
    textMuted: '#64748b',
    border: '#e2e8f0',
    accent: '#f1f5f9'
  }

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, padding: '40px' }}>
      <header style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: theme.text, margin: 0 }}>Exams Management</h1>
          <p style={{ color: theme.textMuted }}>Monitor and control active assessment sessions.</p>
        </div>
        <button onClick={load} style={SecondaryButtonStyle(theme)}>↺ Refresh</button>
      </header>

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>
      ) : exams.length === 0 ? (
        <div style={{ background: theme.card, padding: '64px', borderRadius: '16px', border: `1px solid ${theme.border}`, textAlign: 'center' }}>
          <p style={{ color: theme.textMuted }}>No exams found. Go to the Generator to create one.</p>
          <button onClick={()=>navigate('/admin/qgs/generate')} style={PrimaryButtonStyle(theme, true)}>Go to Generator</button>
        </div>
      ) : (
        <div style={{ background: theme.card, borderRadius: '16px', border: `1px solid ${theme.border}`, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: theme.accent }}>
              <tr style={{ textAlign: 'left' }}>
                <th style={ThStyle(theme)}>Exam Details</th>
                <th style={ThStyle(theme)}>Code & OTP</th>
                <th style={ThStyle(theme)}>Students</th>
                <th style={ThStyle(theme)}>Status</th>
                <th style={ThStyle(theme)}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {exams.map(e => (
                <tr key={e.exam_code} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td style={TdStyle}>
                    <div style={{ fontWeight: 700 }}>{e.title}</div>
                    <div style={{ fontSize: '11px', color: theme.textMuted }}>Questions: {e.question_count}</div>
                  </td>
                  <td style={TdStyle}>
                    <code style={{ background: theme.accent, padding: '4px 8px', borderRadius: '4px', fontSize: '12px', color: theme.primary }}>{e.exam_code}</code>
                    <div style={{ marginTop: '4px', fontSize: '12px', fontWeight: 600 }}>OTP: {e.verification_code || '—'}</div>
                  </td>
                  <td style={TdStyle}>{e.assigned_students === 0 ? 'Public' : `${e.assigned_students} Enrolled`}</td>
                  <td style={TdStyle}>
                    <span style={{ 
                      padding: '4px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: 700, 
                      background: e.is_active ? '#dcfce7' : '#f1f5f9', 
                      color: e.is_active ? '#166534' : '#64748b' 
                    }}>
                      {e.is_active ? 'ACTIVE' : 'CLOSED'}
                    </span>
                  </td>
                  <td style={TdStyle}>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button onClick={()=>navigate(`/admin/qgs/exams/${e.exam_code}/results`)} style={{ ...SecondaryButtonStyle(theme), color: theme.primary }}>View Results</button>
                      {e.is_active && (
                        <button onClick={()=>terminate(e.exam_code)} style={{ ...SecondaryButtonStyle(theme), color: '#ef4444', borderColor: '#fee2e2' }}>Terminate</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const ThStyle = (t) => ({ padding: '16px 24px', fontSize: '11px', color: t.textMuted, textTransform: 'uppercase', fontWeight: 800 })
const TdStyle = { padding: '16px 24px', fontSize: '14px' }
const PrimaryButtonStyle = (t, small=false) => ({ width: small ? 'auto' : '100%', padding: '12px 24px', borderRadius: '10px', background: t.primary, color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: '14px', marginTop: '16px' })
const SecondaryButtonStyle = (t) => ({ padding: '8px 16px', borderRadius: '8px', background: 'white', border: `1px solid ${t.border}`, color: t.text, fontWeight: 600, cursor: 'pointer', fontSize: '12px' })
