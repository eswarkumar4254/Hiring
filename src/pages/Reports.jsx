import { useState } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, FunnelChart, Funnel, LabelList
} from 'recharts'
import {
  hiringTrend, skillDemand, departmentData,
  funnel, timeToHireByDept, diversityData
} from '../data/mockData'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'var(--bg-secondary)', border:'1px solid var(--border)', borderRadius:10, padding:'10px 14px', fontSize:12 }}>
      <div style={{ color:'var(--text-muted)', marginBottom:6, fontWeight:600 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color:p.color || p.fill || 'var(--text-primary)', fontWeight:600, marginBottom:2 }}>{p.name}: {p.value}</div>
      ))}
    </div>
  )
}

const reportCards = [
  { label:'Total Applications', value:'920', sub:'This month', color:'var(--accent)', icon:'📥', change:'+18%', up:true },
  { label:'Hired', value:'74', sub:'This month', color:'var(--emerald)', icon:'✅', change:'+22%', up:true },
  { label:'Offer Acceptance Rate', value:'77%', sub:'↑ from 68%', color:'var(--violet)', icon:'🤝', change:'+9%', up:true },
  { label:'Avg. Time to Hire', value:'11d', sub:'↓ from 18d', color:'var(--amber)', icon:'⚡', change:'-7d', up:true },
  { label:'Cost per Hire', value:'₹18k', sub:'↓ 31% vs last yr', color:'var(--cyan)', icon:'💰', change:'-31%', up:true },
  { label:'Diversity Hire %', value:'41%', sub:'Female candidates', color:'var(--rose)', icon:'🌈', change:'+6%', up:true },
]

export default function Reports() {
  const [activeTab, setActiveTab] = useState('overview')
  const [period, setPeriod] = useState('monthly')

  return (
    <div className="fade-up">
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 }}>
        <div>
          <h1 style={{ fontSize:26, fontWeight:800, fontFamily:'Outfit,sans-serif', marginBottom:4 }}>Reports & Analytics</h1>
          <p style={{ fontSize:13, color:'var(--text-muted)' }}>AI-powered hiring intelligence · Forecasting · Diversity · Funnel analysis</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          {['weekly','monthly','quarterly'].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className="btn btn-sm"
              style={{
                background: period===p ? 'var(--accent)' : 'var(--bg-card)',
                color: period===p ? '#fff' : 'var(--text-secondary)',
                border: `1px solid ${period===p ? 'var(--accent)' : 'var(--border)'}`,
                textTransform:'capitalize'
              }}
            >{p}</button>
          ))}
          <button className="btn btn-sm btn-secondary">📥 Export PDF</button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:14, marginBottom:24 }}>
        {reportCards.map(m => (
          <div key={m.label} className="metric-card" style={{ '--accent-color':m.color }}>
            <div className="metric-icon" style={{ background:`${m.color}22` }}>
              <span style={{ fontSize:20 }}>{m.icon}</span>
            </div>
            <div className="metric-label">{m.label}</div>
            <div className="metric-value" style={{ color:m.color, fontSize:28 }}>{m.value}</div>
            <div className="metric-change" style={{ color:'var(--emerald)' }}>▲ {m.change} · {m.sub}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:4, marginBottom:20, background:'var(--bg-card)', borderRadius:10, padding:4, border:'1px solid var(--border)', width:'fit-content' }}>
        {['overview','funnel','skills','diversity','forecasting'].map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding:'7px 18px', borderRadius:7,
            background: activeTab===t ? 'var(--amber)' : 'transparent',
            color: activeTab===t ? '#fff' : 'var(--text-secondary)',
            fontWeight:600, fontSize:13, cursor:'pointer', border:'none',
            textTransform:'capitalize', transition:'all 0.2s'
          }}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {/* Hiring trend + Dept pie */}
          <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:16 }}>
            <div className="card" style={{ padding:20 }}>
              <div className="section-title" style={{ marginBottom:4 }}>Application & Hire Volume</div>
              <div className="section-subtitle" style={{ marginBottom:16 }}>7-month hiring pipeline trend</div>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={hiringTrend}>
                  <defs>
                    <linearGradient id="gApp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="gHired" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize:12, color:'#94a3b8' }} />
                  <Area type="monotone" dataKey="applications" stroke="#6366f1" strokeWidth={2} fill="url(#gApp)" name="Applications" />
                  <Area type="monotone" dataKey="hired" stroke="#10b981" strokeWidth={2} fill="url(#gHired)" name="Hired" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card" style={{ padding:20 }}>
              <div className="section-title" style={{ marginBottom:4 }}>Hires by Department</div>
              <div className="section-subtitle" style={{ marginBottom:12 }}>Distribution this month</div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={departmentData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={4} dataKey="value">
                    {departmentData.map((d,i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background:'var(--bg-secondary)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display:'flex', flexDirection:'column', gap:6, marginTop:8 }}>
                {departmentData.map(d => (
                  <div key={d.name} style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                      <div style={{ width:8, height:8, borderRadius:'50%', background:d.color }} />
                      <span style={{ fontSize:12, color:'var(--text-secondary)' }}>{d.name}</span>
                    </div>
                    <span style={{ fontSize:12, fontWeight:700 }}>{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Time to hire bar */}
          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:4 }}>Time-to-Hire by Department</div>
            <div className="section-subtitle" style={{ marginBottom:16 }}>Average days from application to offer</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={timeToHireByDept} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="dept" tick={{ fill:'#94a3b8', fontSize:12 }} axisLine={false} tickLine={false} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="days" fill="#6366f1" radius={[0,6,6,0]} name="Days" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'funnel' && (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:4 }}>Hiring Funnel</div>
            <div className="section-subtitle" style={{ marginBottom:20 }}>Conversion from application to hire</div>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {funnel.map((f,i) => (
                <div key={f.stage}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                    <span style={{ fontSize:13, fontWeight:500 }}>{f.stage}</span>
                    <div>
                      <span style={{ fontWeight:700, fontSize:15, color:'var(--accent)' }}>{f.count.toLocaleString()}</span>
                      <span style={{ fontSize:12, color:'var(--text-muted)', marginLeft:8 }}>{f.pct}%</span>
                    </div>
                  </div>
                  <div className="progress-bar" style={{ height:10 }}>
                    <div className="progress-fill" style={{
                      width:`${f.pct}%`,
                      background:`hsl(${240 - i*30},70%,65%)`
                    }} />
                  </div>
                  {i < funnel.length-1 && (
                    <div style={{ fontSize:11, color:'var(--text-muted)', textAlign:'right', marginTop:3 }}>
                      ↓ {((funnel[i+1].count/f.count)*100).toFixed(0)}% conversion
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:4 }}>Drop-off Analysis</div>
            <div className="section-subtitle" style={{ marginBottom:16 }}>AI-identified friction points</div>
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {[
                { stage:'Application → Screening', dropoff:'48%', reason:'Skill gap — job requirements too narrow', action:'Adjust JD keywords', severity:'high' },
                { stage:'Screening → Assessment', dropoff:'56%', reason:'Candidate drop-off — assessment too long', action:'Shorten to 45min', severity:'medium' },
                { stage:'Assessment → Interview', dropoff:'55%', reason:'Long wait time — avg 8 days', action:'Enable Voice Agent', severity:'high' },
                { stage:'Interview → Offer', dropoff:'67%', reason:'Offer package below market rate', action:'Review salary bands', severity:'medium' },
                { stage:'Offer → Hire', dropoff:'23%', reason:'Counter-offers from other companies', action:'Fast-track onboarding', severity:'low' },
              ].map(d => (
                <div key={d.stage} style={{ background:'var(--bg-primary)', borderRadius:10, padding:12, border:'1px solid var(--border)' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
                    <span style={{ fontSize:12, fontWeight:600, color:'var(--text-secondary)' }}>{d.stage}</span>
                    <span style={{ fontSize:13, fontWeight:800, color: d.severity==='high'?'var(--rose)':d.severity==='medium'?'var(--amber)':'var(--emerald)' }}>-{d.dropoff}</span>
                  </div>
                  <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:6 }}>{d.reason}</div>
                  <div style={{ fontSize:12, color:'var(--accent)', fontWeight:500 }}>💡 {d.action}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'skills' && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:4 }}>Skill Demand vs Supply</div>
            <div className="section-subtitle" style={{ marginBottom:16 }}>Market intelligence from talent graph — identifies hiring risk</div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={skillDemand}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="skill" tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} domain={[0,100]} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize:12, color:'#94a3b8' }} />
                <Bar dataKey="demand" fill="#6366f1" radius={[4,4,0,0]} name="Demand" />
                <Bar dataKey="supply" fill="#10b981" radius={[4,4,0,0]} name="Supply" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:14 }}>Skill Gap Intelligence Table</div>
            <table className="data-table">
              <thead><tr><th>Skill</th><th>Market Demand</th><th>Candidate Supply</th><th>Gap Score</th><th>Avg. Salary Premium</th><th>Recommendation</th></tr></thead>
              <tbody>
                {skillDemand.map(s => {
                  const gap = s.demand - s.supply
                  return (
                    <tr key={s.skill}>
                      <td style={{ fontWeight:600 }}>{s.skill}</td>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div className="progress-bar" style={{ width:80 }}>
                            <div className="progress-fill" style={{ width:`${s.demand}%`, background:'var(--accent)' }} />
                          </div>
                          <span style={{ fontSize:12 }}>{s.demand}%</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div className="progress-bar" style={{ width:80 }}>
                            <div className="progress-fill" style={{ width:`${s.supply}%`, background:'var(--emerald)' }} />
                          </div>
                          <span style={{ fontSize:12 }}>{s.supply}%</span>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight:700, color: gap>20?'var(--rose)':gap>10?'var(--amber)':'var(--emerald)' }}>
                          {gap>0?`+${gap}`:`${gap}`} pts
                        </span>
                      </td>
                      <td style={{ color:'var(--emerald)', fontWeight:600 }}>+{Math.floor(gap*0.8+8)}%</td>
                      <td>
                        <span className={`badge ${gap>20?'badge-rose':gap>10?'badge-amber':'badge-emerald'}`}>
                          {gap>20?'Critical Gap':gap>10?'Monitor':'Balanced'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'diversity' && (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:4 }}>Diversity Breakdown</div>
            <div className="section-subtitle" style={{ marginBottom:16 }}>Inclusive hiring metrics</div>
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {diversityData.map(d => (
                <div key={d.category}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                    <span style={{ fontSize:13 }}>{d.category}</span>
                    <span style={{ fontWeight:700, color:'var(--accent)' }}>{d.pct}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{
                      width:`${d.pct}%`,
                      background:'linear-gradient(90deg,var(--accent),var(--violet))'
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:4 }}>Inclusion Score</div>
            <div className="section-subtitle" style={{ marginBottom:16 }}>TRIVEDA AI measures bias in every pipeline step</div>
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {[
                { stage:'Resume Screening', score:96, note:'BERT-based, keyword-blind' },
                { stage:'Skill Assessment', score:99, note:'CodeBERT — zero demographic signals' },
                { stage:'Voice Interview', score:91, note:'Sentiment-neutral scoring model' },
                { stage:'Final Ranking', score:94, note:'SHAP-verified, bias-corrected XGBoost' },
              ].map(s => (
                <div key={s.stage} style={{ background:'var(--bg-primary)', borderRadius:10, padding:14, border:'1px solid var(--border)' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                    <div>
                      <div style={{ fontWeight:600, fontSize:13.5 }}>{s.stage}</div>
                      <div style={{ fontSize:12, color:'var(--text-muted)' }}>{s.note}</div>
                    </div>
                    <div style={{ textAlign:'right' }}>
                      <div style={{ fontSize:22, fontWeight:900, fontFamily:'Outfit,sans-serif', color: s.score>=95?'var(--emerald)':'var(--accent)' }}>{s.score}</div>
                      <div style={{ fontSize:11, color:'var(--text-muted)' }}>/100</div>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width:`${s.score}%`, background:'var(--emerald)' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'forecasting' && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <div className="card" style={{ padding:20 }}>
              <div className="section-title" style={{ marginBottom:4 }}>Hiring Forecast — Next 6 Months</div>
              <div className="section-subtitle" style={{ marginBottom:16 }}>LSTM time-series model · 91% confidence interval</div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={[
                  { m:'May', actual:74, forecast:74 },
                  { m:'Jun', actual:null, forecast:88 },
                  { m:'Jul', actual:null, forecast:96 },
                  { m:'Aug', actual:null, forecast:102 },
                  { m:'Sep', actual:null, forecast:91 },
                  { m:'Oct', actual:null, forecast:110 },
                ]}>
                  <defs>
                    <linearGradient id="gForecast" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="gActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="m" tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize:12, color:'#94a3b8' }} />
                  <Area type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={2} fill="url(#gActual)" name="Actual" connectNulls={false} />
                  <Area type="monotone" dataKey="forecast" stroke="#8b5cf6" strokeWidth={2} fill="url(#gForecast)" strokeDasharray="5 5" name="Forecast" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card" style={{ padding:20 }}>
              <div className="section-title" style={{ marginBottom:4 }}>Time-to-Hire Trend</div>
              <div className="section-subtitle" style={{ marginBottom:16 }}>Projected to reach 8 days by Q3 2025</div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={hiringTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill:'#475569', fontSize:12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="time" stroke="var(--amber)" strokeWidth={2.5} dot={{ fill:'var(--amber)', r:4 }} name="Days to Hire" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card" style={{ padding:20 }}>
            <div className="section-title" style={{ marginBottom:14 }}>AI Recommendations</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {[
                { icon:'🤖', title:'Autonomous Hiring', desc:'Enable full AI pipeline for junior roles. Estimated 40% reduction in time-to-hire with 92% quality match.', color:'var(--accent)', badge:'High Impact' },
                { icon:'🎙️', title:'Scale Voice Agent', desc:'Increase Voice Interview capacity to 50 concurrent calls. Projected 3x interview throughput.', color:'var(--violet)', badge:'Quick Win' },
                { icon:'📈', title:'Expand to Tier 2', desc:'Talent graph signals strong supply of ML talent in Pune, Indore, Coimbatore at 35% lower cost.', color:'var(--emerald)', badge:'Cost Saving' },
              ].map(r => (
                <div key={r.title} style={{
                  background:`${r.color}11`, border:`1px solid ${r.color}33`,
                  borderRadius:12, padding:18
                }}>
                  <div style={{ fontSize:28, marginBottom:10 }}>{r.icon}</div>
                  <div style={{ fontWeight:700, fontSize:14, marginBottom:6, color:r.color }}>{r.title}</div>
                  <div style={{ fontSize:12.5, color:'var(--text-secondary)', lineHeight:1.6, marginBottom:12 }}>{r.desc}</div>
                  <span className="badge" style={{ background:`${r.color}22`, color:r.color, border:`1px solid ${r.color}44` }}>{r.badge}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
