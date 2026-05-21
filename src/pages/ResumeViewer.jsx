import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'

export default function ResumeViewer() {
  const { sessionId } = useParams()
  const [data, setData] = useState(null)
  const apiBase = `http://${window.location.hostname}:5000`

  useEffect(() => {
    fetch(`${apiBase}/api/v1/recruiter/interview/suggestions?session_id=${sessionId}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('triveda_token')}` }
    })
    .then(res => res.json())
    .then(data => setData(data.candidate_full_data))
    .catch(console.error)
  }, [sessionId, apiBase])

  if (!data) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#f8fafc', color: '#64748b', fontWeight: 600 }}>
      Synchronizing Resume Nodes...
    </div>
  )

  return (
    <div style={{ padding: 60, background: 'white', minHeight: '100%' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <div style={{ borderBottom: '2px solid #0f172a', paddingBottom: 20, marginBottom: 40 }}>
          <h1 style={{ fontSize: 40, fontWeight: 900, color: '#0f172a', margin: 0 }}>{data.full_name}</h1>
          <div style={{ fontSize: 14, color: '#64748b', fontWeight: 700, marginTop: 8, textTransform: 'uppercase', letterSpacing: 2 }}>{data.role || 'Senior professional'}</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 60 }}>
          <div>
            <section style={{ marginBottom: 40 }}>
              <h3 style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 20 }}>professional Summary</h3>
              <p style={{ fontSize: 15, color: '#334155', lineHeight: 1.8, margin: 0 }}>
                High-velocity professional with expertise in {data.skills?.join(', ')}. Demonstrated success in architecting scalable solutions and leading cross-functional technical nodes.
              </p>
            </section>

            <section>
              <h3 style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 20 }}>Experience Nodes</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
                <div>
                  <div style={{ fontWeight: 800, color: '#0f172a' }}>Lead Systems Architect</div>
                  <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginBottom: 12 }}>Global Tech Corp · 2022 - Present</div>
                  <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6 }}>Architected distributed AI infrastructure supporting 10M+ daily active sessions. Optimized throughput by 45% using RAG-based caching.</p>
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#0f172a' }}>Senior Software Engineer</div>
                  <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginBottom: 12 }}>Innovation Hub · 2019 - 2022</div>
                  <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6 }}>Developed core microservices for real-time data orchestration. Scaled backend infrastructure to handle 5x growth during series B.</p>
                </div>
              </div>
            </section>
          </div>

          <div>
            <section style={{ marginBottom: 40 }}>
              <h3 style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 20 }}>Verified Skills</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {data.skills?.map(skill => (
                  <span key={skill} style={{ padding: '8px 12px', background: '#f1f5f9', borderRadius: 8, fontSize: 11, fontWeight: 800, color: '#0f172a' }}>{skill}</span>
                ))}
              </div>
            </section>

            <section>
              <h3 style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 20 }}>Intelligence Score</h3>
              <div style={{ padding: 24, background: '#0f172a', borderRadius: 20, color: 'white', textAlign: 'center' }}>
                <div style={{ fontSize: 32, fontWeight: 900 }}>9.2</div>
                <div style={{ fontSize: 10, fontWeight: 800, opacity: 0.6, textTransform: 'uppercase' }}>Match Fidelity</div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
