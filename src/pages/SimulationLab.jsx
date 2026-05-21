import { useState } from 'react'

export default function SimulationLab() {
  const [view, setView] = useState('split') // 'split' | 'recruiter' | 'candidate'

  return (
    <div style={{ height: '100vh', width: '100vw', background: '#0f172a', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Simulation Header */}
      <div style={{ height: 64, background: '#1e293b', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ background: 'white', color: 'black', borderRadius: 4, width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14 }}>I</div>
          <span style={{ color: 'white', fontWeight: 800, letterSpacing: 1 }}>TRIVEDA SIMULATION LAB</span>
        </div>

        <div style={{ display: 'flex', background: '#0f172a', borderRadius: 8, padding: 4 }}>
          <button 
            onClick={() => setView('split')}
            style={{ padding: '6px 16px', borderRadius: 6, border: 'none', background: view === 'split' ? '#334155' : 'transparent', color: 'white', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
          >SPLIT VIEW</button>
          <button 
            onClick={() => setView('recruiter')}
            style={{ padding: '6px 16px', borderRadius: 6, border: 'none', background: view === 'recruiter' ? '#334155' : 'transparent', color: 'white', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
          >RECRUITER ONLY</button>
          <button 
            onClick={() => setView('candidate')}
            style={{ padding: '6px 16px', borderRadius: 6, border: 'none', background: view === 'candidate' ? '#334155' : 'transparent', color: 'white', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
          >CANDIDATE ONLY</button>
        </div>

        <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 700 }}>
          STATUS: <span style={{ color: '#10b981' }}>LIVE ENVIRONMENT</span>
        </div>
      </div>

      {/* Iframe Stage */}
      <div style={{ flex: 1, display: 'flex', background: '#020617', padding: 12, gap: 12 }}>
        {(view === 'split' || view === 'recruiter') && (
          <div style={{ flex: 1, position: 'relative', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(0,0,0,0.6)', padding: '4px 12px', borderRadius: 6, color: 'white', fontSize: 10, fontWeight: 900, zIndex: 5, backdropFilter: 'blur(4px)' }}>RECRUITER CONSOLE</div>
            <iframe 
              src="/recruiter" 
              style={{ width: '100%', height: '100%', border: 'none', background: 'white' }}
              title="Recruiter Portal"
            />
          </div>
        )}

        {(view === 'split' || view === 'candidate') && (
          <div style={{ flex: 1, position: 'relative', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(0,0,0,0.6)', padding: '4px 12px', borderRadius: 6, color: 'white', fontSize: 10, fontWeight: 900, zIndex: 5, backdropFilter: 'blur(4px)' }}>CANDIDATE WORKSPACE</div>
            <iframe 
              src="/candidate" 
              style={{ width: '100%', height: '100%', border: 'none', background: 'white' }}
              title="Candidate Portal"
            />
          </div>
        )}
      </div>
    </div>
  )
}
