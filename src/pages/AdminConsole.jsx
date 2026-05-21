import { useState } from 'react'
import { services, kafkaTopics } from '../data/mockData'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const systemMetrics = [
  { label:'Total Microservices', value:'15', color:'var(--accent)', icon:'⚙️', bg:'rgba(99,102,241,0.12)' },
  { label:'System Uptime', value:'99.7%', color:'var(--emerald)', icon:'💚', bg:'rgba(16,185,129,0.12)' },
  { label:'Events/min (Kafka)', value:'8.4k', color:'var(--violet)', icon:'⚡', bg:'rgba(139,92,246,0.12)' },
  { label:'Active Users', value:'1,204', color:'var(--amber)', icon:'👥', bg:'rgba(245,158,11,0.12)' },
]

const throughputData = Array.from({length:12},(_,i)=>({
  t:`${i*5}m`, events: Math.floor(7000+Math.random()*2000)
}))

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'var(--bg-secondary)', border:'1px solid var(--border)', borderRadius:10, padding:'10px 14px', fontSize:13 }}>
      <div style={{ color:'var(--text-muted)', marginBottom:4 }}>{label}</div>
      <div style={{ color:'var(--accent)', fontWeight:600 }}>Events: {payload[0].value.toLocaleString()}</div>
    </div>
  )
}

export default function AdminConsole() {
  const [activeTab, setActiveTab] = useState('services')

  const online = services.filter(s=>s.status==='online').length
  const warning = services.filter(s=>s.status==='warning').length

  return (
    <div className="fade-up admin-theme">
      {/* Metrics */}
      <div className="metric-grid" style={{ marginBottom:24 }}>
        {systemMetrics.map(m => (
          <div key={m.label} className="metric-card" style={{ '--accent-color':m.color }}>
            <div className="metric-icon" style={{ background:m.bg }}>
              <span style={{ fontSize:20 }}>{m.icon}</span>
            </div>
            <div className="metric-label">{m.label}</div>
            <div className="metric-value" style={{ color:m.color }}>{m.value}</div>
            <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:6 }}>Real-time monitoring</div>
          </div>
        ))}
      </div>

      {/* Status summary */}
      <div style={{ display:'flex', gap:12, marginBottom:24 }}>
        <div style={{ background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.3)', borderRadius:10, padding:'12px 20px', display:'flex', alignItems:'center', gap:10 }}>
          <span style={{ width:10, height:10, borderRadius:'50%', background:'var(--emerald)', display:'inline-block' }} />
          <span style={{ color:'var(--emerald)', fontWeight:700 }}>{online} Services Online</span>
        </div>
        <div style={{ background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.3)', borderRadius:10, padding:'12px 20px', display:'flex', alignItems:'center', gap:10 }}>
          <span style={{ width:10, height:10, borderRadius:'50%', background:'var(--amber)', display:'inline-block' }} />
          <span style={{ color:'var(--amber)', fontWeight:700 }}>{warning} Services Degraded</span>
        </div>
        <div style={{ marginLeft:'auto', display:'flex', gap:8 }}>
          <button className="btn btn-secondary btn-sm">📊 Grafana</button>
          <button className="btn btn-secondary btn-sm">📋 Logs</button>
          <button className="btn btn-primary btn-sm">⚙️ Configure</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:4, marginBottom:20, background:'var(--bg-card)', borderRadius:10, padding:4, border:'1px solid var(--border)', width:'fit-content' }}>
        {['services','kafka','database','security'].map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding:'7px 18px', borderRadius:7,
            background: activeTab===t ? 'var(--accent)' : 'transparent',
            color: activeTab===t ? '#fff' : 'var(--text-secondary)',
            fontWeight:600, fontSize:13, cursor:'pointer', border:'none',
            textTransform:'capitalize', transition:'all 0.2s'
          }}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>
        ))}
      </div>

      {activeTab === 'services' && (
        <>
          {/* Throughput chart */}
          <div className="card" style={{ padding:20, marginBottom:20 }}>
            <div className="section-header">
              <div>
                <div className="section-title">Kafka Event Throughput</div>
                <div className="section-subtitle">Events per minute — last 60 minutes</div>
              </div>
              <span className="badge badge-emerald">Live</span>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={throughputData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="t" tick={{ fill:'#475569', fontSize:11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill:'#475569', fontSize:11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="events" stroke="var(--accent)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Service grid */}
          <div className="service-grid">
            {services.map(s => (
              <div key={s.name} className="service-card">
                <div className={`service-dot ${s.status}`} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{s.name}</div>
                  <div style={{ fontSize:11, color:'var(--text-muted)', display:'flex', gap:8, marginTop:2 }}>
                    <span>⚡ {s.latency}</span>
                    <span>↑ {s.uptime}</span>
                  </div>
                </div>
                <div style={{ fontSize:11, color:'var(--text-muted)', textAlign:'right' }}>
                  <div style={{ fontWeight:600, color:'var(--text-secondary)' }}>{s.requests.toLocaleString()}</div>
                  <div>req/min</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {activeTab === 'kafka' && (
        <div className="card" style={{ padding:20 }}>
          <div className="section-header">
            <div>
              <div className="section-title">Kafka Topic Dashboard</div>
              <div className="section-subtitle">Event bus topology — Apache Kafka</div>
            </div>
            <span className="badge badge-accent">8 Brokers · 3 Partitions</span>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Topic</th><th>Throughput</th><th>Consumer Lag</th><th>Status</th><th>Retention</th></tr>
            </thead>
            <tbody>
              {kafkaTopics.map(t => (
                <tr key={t.topic}>
                  <td>
                    <code style={{ background:'var(--bg-card-hover)', padding:'2px 8px', borderRadius:5, fontSize:12, color:'var(--accent)' }}>{t.topic}</code>
                  </td>
                  <td style={{ fontWeight:600, color:'var(--text-primary)' }}>{t.throughput}</td>
                  <td>
                    <span style={{ fontWeight:700, color: t.lag===0?'var(--emerald)':t.lag<10?'var(--amber)':'var(--rose)' }}>
                      {t.lag === 0 ? '✓ 0' : t.lag}
                    </span>
                  </td>
                  <td><span className={`badge ${t.lag===0?'badge-emerald':'badge-amber'}`}>{t.lag===0?'Healthy':'Lag'}</span></td>
                  <td style={{ fontSize:12, color:'var(--text-muted)' }}>7 days</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Architecture visual */}
          <div style={{ marginTop:24, padding:20, background:'var(--bg-primary)', borderRadius:12, border:'1px solid var(--border)' }}>
            <div style={{ fontSize:13, fontWeight:600, color:'var(--text-muted)', marginBottom:14, textTransform:'uppercase', letterSpacing:'0.8px' }}>Event Flow Architecture</div>
            <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
              {['Resume Svc','KG Service','Matching Engine','ATS Workflow','Notification Svc'].map((s,i,arr) => (
                <>
                  <div key={s} style={{ background:'var(--accent-glow)', border:'1px solid var(--border-accent)', borderRadius:8, padding:'6px 12px', fontSize:12, fontWeight:600, color:'var(--accent)' }}>{s}</div>
                  {i<arr.length-1 && <span style={{ color:'var(--text-muted)', fontSize:18 }}>→</span>}
                </>
              ))}
              <span style={{ color:'var(--text-muted)', fontSize:18 }}>⟲</span>
              <div style={{ background:'rgba(139,92,246,0.15)', border:'1px solid rgba(139,92,246,0.3)', borderRadius:8, padding:'6px 12px', fontSize:12, fontWeight:600, color:'var(--violet)' }}>Apache Kafka</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'database' && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:16 }}>
          {[
            { name:'PostgreSQL', icon:'🐘', color:'var(--cyan)', status:'Healthy', queries:'2,840/min', size:'48.2 GB', tables:24, desc:'Structured data — jobs, users, offers' },
            { name:'FAISS Vector DB', icon:'🔢', color:'var(--accent)', status:'Healthy', queries:'1,240/min', size:'12.8 GB', tables:6, desc:'Resume & job embeddings for semantic search' },
            { name:'Neo4j Graph DB', icon:'🕸️', color:'var(--violet)', status:'Healthy', queries:'560/min', size:'8.4 GB', tables:0, desc:'Candidate → Skills → Roles relationships' },
            { name:'Redis Cache', icon:'⚡', color:'var(--rose)', status:'Healthy', queries:'12,400/min', size:'2.1 GB', tables:0, desc:'Session data, fast lookups, queue results' },
          ].map(db => (
            <div key={db.name} className="card" style={{ padding:20 }}>
              <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
                <div style={{ width:44, height:44, borderRadius:12, background:`${db.color}22`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:22 }}>{db.icon}</div>
                <div>
                  <div style={{ fontWeight:700, fontSize:15 }}>{db.name}</div>
                  <div style={{ fontSize:12, color:'var(--text-muted)' }}>{db.desc}</div>
                </div>
                <span className="badge badge-emerald" style={{ marginLeft:'auto' }}>{db.status}</span>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10 }}>
                {[{l:'Queries/min',v:db.queries},{l:'Size',v:db.size},{l:db.tables?'Tables':'Nodes',v:db.tables||'48k'}].map(s => (
                  <div key={s.l} style={{ background:'var(--bg-primary)', borderRadius:8, padding:'10px 12px' }}>
                    <div style={{ fontSize:10, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.6px' }}>{s.l}</div>
                    <div style={{ fontWeight:700, fontSize:15, color:db.color, marginTop:3 }}>{s.v}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'security' && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:16 }}>Fraud Detection Dashboard</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
              {[
                { l:'Checks Today', v:'445', color:'var(--accent)' },
                { l:'Flagged', v:'3', color:'var(--rose)' },
                { l:'Passed', v:'442', color:'var(--emerald)' },
                { l:'Accuracy', v:'99.3%', color:'var(--violet)' },
              ].map(s => (
                <div key={s.l} style={{ background:'var(--bg-card-hover)', borderRadius:10, padding:'14px 16px', textAlign:'center' }}>
                  <div style={{ fontSize:24, fontWeight:900, fontFamily:'Outfit,sans-serif', color:s.color }}>{s.v}</div>
                  <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:4 }}>{s.l}</div>
                </div>
              ))}
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {[
                { candidate:'Suspicious Profile #1', reason:'Duplicate resume detected across 3 accounts', risk:'High', model:'Isolation Forest' },
                { candidate:'Suspicious Profile #2', reason:'Assessment completed in abnormally short time (1m 42s)', risk:'Medium', model:'Autoencoder' },
                { candidate:'Suspicious Profile #3', reason:'Location mismatch — VPN detected during interview', risk:'Medium', model:'Anomaly Detector' },
              ].map((f,i) => (
                <div key={i} style={{ background:'rgba(244,63,94,0.05)', border:'1px solid rgba(244,63,94,0.2)', borderRadius:10, padding:14, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <div>
                    <div style={{ fontWeight:600, fontSize:13.5 }}>{f.candidate}</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:3 }}>{f.reason}</div>
                    <div style={{ fontSize:11, color:'var(--violet)', marginTop:4 }}>Model: {f.model}</div>
                  </div>
                  <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                    <span className={`badge ${f.risk==='High'?'badge-rose':'badge-amber'}`}>{f.risk} Risk</span>
                    <button className="btn btn-sm btn-secondary">Review</button>
                    <button className="btn btn-sm" style={{ background:'rgba(244,63,94,0.15)', color:'var(--rose)', border:'1px solid rgba(244,63,94,0.3)' }}>Block</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:14 }}>Auth & Access Logs</div>
            <table className="data-table">
              <thead><tr><th>User</th><th>Role</th><th>Action</th><th>IP</th><th>Time</th><th>Status</th></tr></thead>
              <tbody>
                {[
                  { user:'admin@TRIVEDA.ai', role:'Admin', action:'Login', ip:'192.168.1.1', time:'10:42 AM', ok:true },
                  { user:'recruiter@TRIVEDA.ai', role:'Recruiter', action:'Export CSV', ip:'10.0.0.45', time:'10:38 AM', ok:true },
                  { user:'unknown@ext.com', role:'Unknown', action:'Login Attempt', ip:'185.234.x.x', time:'10:31 AM', ok:false },
                ].map((l,i) => (
                  <tr key={i}>
                    <td style={{ fontWeight:600, fontSize:13 }}>{l.user}</td>
                    <td><span className="badge badge-violet" style={{ fontSize:10 }}>{l.role}</span></td>
                    <td style={{ fontSize:13 }}>{l.action}</td>
                    <td><code style={{ fontSize:12, color:'var(--text-muted)' }}>{l.ip}</code></td>
                    <td style={{ fontSize:12, color:'var(--text-muted)' }}>{l.time}</td>
                    <td><span className={`badge ${l.ok?'badge-emerald':'badge-rose'}`}>{l.ok?'OK':'BLOCKED'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
