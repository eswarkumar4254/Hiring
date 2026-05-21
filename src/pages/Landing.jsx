import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'

export default function Landing() {
  const navigate = useNavigate()
  const [currentBg, setCurrentBg] = useState(0)
  const scrollRef = useState(null)[0] // Placeholder for ref logic in simplified edits
  // In a real component we would use useRef, but I will implement it directly in the replacement

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBg(prev => (prev + 1) % 3)
    }, 5000)
    return () => clearInterval(timer)
  }, [])

  // Auto-scroll logic for features
  useEffect(() => {
    const scrollContainer = document.getElementById('feature-stage');
    if (!scrollContainer) return;

    let scrollAmount = 0;
    const step = 1; // Smooth slow speed
    const interval = setInterval(() => {
      if (scrollContainer.scrollLeft >= (scrollContainer.scrollWidth - scrollContainer.clientWidth - 1)) {
        scrollContainer.scrollLeft = 0;
        scrollAmount = 0;
      } else {
        scrollContainer.scrollLeft += step;
        scrollAmount += step;
      }
    }, 40);

    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'white' }}>
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes zoomIn {
          from { transform: scale(1); }
          to { transform: scale(1.1); }
        }
        @keyframes gradientMove {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes float {
          0% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
          100% { transform: translateY(0px) rotate(0deg); }
        }
        .hero-animate {
          animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          opacity: 0;
        }
        .hero-delay-1 { animation-delay: 0.1s; }
        .hero-delay-2 { animation-delay: 0.2s; }
        .hero-delay-3 { animation-delay: 0.3s; }
        .hero-delay-4 { animation-delay: 0.4s; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .feature-card {
          transition: all 0.6s cubic-bezier(0.16, 1, 0.3, 1);
          transform-style: preserve-3d;
        }
        .feature-card:hover {
          transform: translateY(-20px) rotateY(10deg) rotateX(5deg);
          box-shadow: 0 40px 80px -20px rgba(0,0,0,0.2);
        }
        .feature-card img {
          transition: transform 1s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .feature-card:hover img {
          transform: scale(1.1) translate(-10px, -10px);
        }
        .shimmer {
          position: absolute;
          top: -100%; left: -100%; width: 50%; height: 300%;
          background: linear-gradient(to right, transparent, rgba(255,255,255,0.2), transparent);
          transform: rotate(45deg);
          transition: all 1s;
          pointer-events: none;
        }
        .feature-card:hover .shimmer {
          left: 150%;
          top: 150%;
        }
        .cta-container {
          background: linear-gradient(-45deg, #0f172a, #1e293b, #0f172a, #334155);
          background-size: 400% 400%;
          animation: gradientMove 15s ease infinite;
          position: relative;
          overflow: hidden;
        }
        .floating-orb {
          position: absolute;
          width: 300px; height: 300px;
          background: radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%);
          border-radius: 50%;
          animation: float 10s ease-in-out infinite;
        }
      `}</style>

      {/* Header Buttons Fix & Navigation */}
      <nav className="topbar" style={{
        position: 'fixed', width: '100%', left: 0, top: 0, zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        padding: '0 40px',
        height: '72px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }} onClick={() => navigate('/')}>
          <div className="logo-icon" style={{ background: 'white', color: 'black', borderRadius: '4px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900 }}>T</div>
          <span className="logo-text" style={{ color: 'white', fontSize: '20px', fontWeight: 800, letterSpacing: '-0.5px' }}>TRIVEDA</span>
        </div>

        <div style={{ display: 'flex', gap: 40, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 32 }}>
            <span className="nav-link" style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.7)', cursor: 'pointer' }} onClick={() => document.getElementById('intelligence').scrollIntoView({ behavior: 'smooth' })}>Solutions</span>
            <span className="nav-link" style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.7)', cursor: 'pointer' }} onClick={() => document.getElementById('stats').scrollIntoView({ behavior: 'smooth' })}>Enterprise</span>
            <span className="nav-link" style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.7)', cursor: 'pointer' }} onClick={() => document.getElementById('stats').scrollIntoView({ behavior: 'smooth' })}>Global</span>
            <span className="nav-link" style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.7)', cursor: 'pointer' }} onClick={() => navigate('/pricing')}>Pricing</span>
            <span className="nav-link" style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.7)', cursor: 'pointer' }} onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })}>Resources</span>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', paddingLeft: '24px', borderLeft: '1px solid rgba(255,255,255,0.1)' }}>
            <button className="btn" style={{ background: 'transparent', border: 'none', fontWeight: 700, fontSize: '14px', color: 'white', cursor: 'pointer' }} onClick={() => navigate('/login')}>Sign In</button>
            <button className="btn" style={{ background: 'white', color: 'black', padding: '10px 24px', borderRadius: '4px', fontSize: '14px', fontWeight: 800, cursor: 'pointer' }} onClick={() => navigate('/login')}>Get Started</button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{
        position: 'relative',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        background: '#0f172a'
      }}>
        {/* Dynamic Background Slider */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
          {[
            'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=2569',
            'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=2070',
            'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&q=80&w=2074'
          ].map((url, idx) => (
            <div
              key={url}
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `linear-gradient(to right, rgba(15, 23, 42, 0.8) 20%, rgba(15, 23, 42, 0.2)), url("${url}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                opacity: currentBg === idx ? 1 : 0,
                transition: 'opacity 1.5s ease-in-out',
                zIndex: currentBg === idx ? 1 : 0,
                animation: currentBg === idx ? 'zoomIn 10s linear forwards' : 'none'
              }}
            />
          ))}
        </div>

        <div style={{
          width: '100%',
          padding: '0 100px',
          position: 'relative',
          zIndex: 2,
          textAlign: 'left'
        }}>
          <div className="hero-animate hero-delay-1" style={{
            fontSize: '12px',
            fontWeight: 800,
            letterSpacing: '4px',
            color: 'rgba(255,255,255,0.5)',
            marginBottom: '16px',
            textTransform: 'uppercase'
          }}>
            Established 2025 · Global AI Backbone
          </div>

          <p className="hero-animate hero-delay-2" style={{
            fontSize: 'clamp(24px, 4vw, 48px)',
            color: 'white',
            maxWidth: '800px',
            marginBottom: 64,
            lineHeight: 1.2,
            fontWeight: 300,
            letterSpacing: '-0.02em',
            fontFamily: 'Outfit, sans-serif'
          }}>
            The autonomous AI workforce platform powering the Fortune 500.
          </p>

          <div className="hero-animate hero-delay-3" style={{ display: 'flex', gap: 24 }}>
            <button className="btn" style={{
              padding: '18px 48px',
              fontSize: 14,
              borderRadius: 4,
              fontWeight: 700,
              letterSpacing: '1px',
              textTransform: 'uppercase',
              background: 'white',
              color: 'black',
              cursor: 'pointer'
            }} onClick={() => navigate('/recruiter')}>
              Recruiter Portal
            </button>
            <button className="btn" style={{
              padding: '18px 48px',
              fontSize: 14,
              borderRadius: 4,
              fontWeight: 700,
              letterSpacing: '1px',
              textTransform: 'uppercase',
              background: 'transparent',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.2)',
              backdropFilter: 'blur(10px)',
              cursor: 'pointer'
            }} onClick={() => navigate('/candidate')}>
              Candidate Portal
            </button>
          </div>
        </div>

        {/* Decorative element */}
        <div className="hero-animate hero-delay-4" style={{
          position: 'absolute',
          bottom: 40,
          left: 40,
          zIndex: 2,
          display: 'flex',
          gap: 40,
          color: 'rgba(255,255,255,0.4)',
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: 2,
          textTransform: 'uppercase'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(255,255,255,0.4)' }} />
            SECURE
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(255,255,255,0.4)' }} />
            SCALABLE
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(255,255,255,0.4)' }} />
            AUTONOMOUS
          </div>
        </div>
      </section>

      {/* Advanced Intelligence Section - Professional Minimalist Redesign */}
      <section id="intelligence" style={{ padding: '160px 0', background: 'white', overflow: 'hidden' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 40px', marginBottom: 100 }}>
          <div style={{ textAlign: 'center' }}>
            <div className="hero-animate hero-delay-1" style={{
              fontSize: 12, fontWeight: 900, color: 'var(--accent)', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 24
            }}>Enterprise Capabilities</div>
            <h2 className="hero-animate hero-delay-2" style={{
              fontSize: 'clamp(32px, 4vw, 48px)', fontWeight: 900, color: '#0f172a', marginBottom: 24, letterSpacing: '-0.04em', fontFamily: 'Outfit, sans-serif'
            }}>The Intelligence Layer</h2>
            <p className="hero-animate hero-delay-3" style={{
              color: '#64748b', fontSize: 18, maxWidth: 700, margin: '0 auto', lineHeight: 1.7
            }}>
              Modular, autonomous modules designed to integrate seamlessly into global enterprise infrastructure.
            </p>
          </div>
        </div>

        <div style={{ maxWidth: '100%', padding: '0 4vw' }}>
          <div
            id="feature-stage"
            style={{
              display: 'flex',
              gap: 32,
              overflowX: 'auto',
              msOverflowStyle: 'none',
              scrollbarWidth: 'none',
              paddingBottom: '40px',
              scrollBehavior: 'smooth',
              WebkitOverflowScrolling: 'touch'
            }}
            className="no-scrollbar"
          >
            {[
              {
                title: 'Neural Sourcing',
                desc: 'Multi-dimensional talent discovery via global metadata pattern matching.',
                icon: '🎯',
                img: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&q=80&w=2070'
              },
              {
                title: 'Integrity Engine',
                desc: 'Real-time biometric and fraud detection for secure remote hiring.',
                icon: '🛡️',
                img: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=2070'
              },
              {
                title: 'Autonomous Flow',
                desc: 'Frictionless, AI-driven coordination across global time zones.',
                icon: '⚡',
                img: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&q=80&w=2070'
              },
              {
                title: 'Shadow Coaching',
                desc: 'Live intelligence during interviews to eliminate bias and improve quality.',
                icon: '🧠',
                img: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&q=80&w=2070'
              },
              {
                title: 'Mobility Graph',
                desc: 'Optimized internal talent allocation via continuous skill mapping.',
                icon: '📊',
                img: 'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&q=80&w=2070'
              },
              {
                title: 'Universal Onboarding',
                desc: 'Platform-agnostic induction workflows for immediate productivity.',
                img: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=2070'
              }
            ].map((f, i) => (
              <div
                key={i}
                className="hero-animate"
                style={{
                  animationDelay: `${0.1 * i}s`,
                  background: 'white',
                  minWidth: '320px',
                  height: '400px',
                  borderRadius: '24px',
                  border: '1px solid #e2e8f0',
                  transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  flexShrink: 0,
                  willChange: 'transform'
                }}
                onMouseOver={e => {
                  e.currentTarget.style.transform = 'translateY(-10px)';
                  e.currentTarget.style.borderColor = '#0f172a';
                  e.currentTarget.style.boxShadow = '0 30px 60px -12px rgba(15, 23, 42, 0.15)';
                  e.currentTarget.querySelector('.card-bg').style.transform = 'scale(1.1)';
                  e.currentTarget.querySelector('.card-overlay').style.opacity = '0.95';
                }}
                onMouseOut={e => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.querySelector('.card-bg').style.transform = 'scale(1)';
                  e.currentTarget.querySelector('.card-overlay').style.opacity = '0.85';
                }}
              >
                {/* Background Image Layer */}
                <div
                  className="card-bg"
                  style={{
                    position: 'absolute', inset: 0,
                    backgroundImage: `url("${f.img}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    transition: 'transform 1.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    zIndex: 0
                  }}
                />

                {/* Sophisticated Overlay */}
                <div
                  className="card-overlay"
                  style={{
                    position: 'absolute', inset: 0,
                    background: 'linear-gradient(to bottom, rgba(15, 23, 42, 0.7) 0%, rgba(15, 23, 42, 0.95) 100%)',
                    opacity: '0.85',
                    transition: 'opacity 0.6s ease',
                    zIndex: 1
                  }}
                />

                <div style={{ position: 'relative', zIndex: 2, padding: '32px', height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 12, color: 'white', letterSpacing: '-0.02em' }}>{f.title}</h3>
                  <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, fontWeight: 500 }}>{f.desc}</p>

                  {/* Footer Detail */}
                  <div style={{
                    marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 10,
                    fontSize: 10, fontWeight: 900, color: 'white',
                    textTransform: 'uppercase', letterSpacing: 2
                  }}>
                    <span>Initialize Module</span>
                    <div style={{ width: 24, height: 1, background: 'rgba(255,255,255,0.3)', transition: 'width 0.3s' }} className="line-accent" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>



      {/* Security & Compliance Section - Dark Theme */}
      <section style={{ padding: '160px 0', background: '#0f172a' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 80, alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 900, color: 'rgba(255,255,255,0.4)', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 24 }}>Trust Infrastructure</div>
              <h2 style={{ fontSize: 36, fontWeight: 900, color: 'white', marginBottom: 24, letterSpacing: '-0.03em', fontFamily: 'Outfit, sans-serif' }}>Enterprise-Grade Compliance.</h2>
              <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 18, lineHeight: 1.7, marginBottom: 40 }}>
                We maintain the highest standards of security and regulatory compliance, ensuring your data remains protected within our autonomous ecosystem.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
                {[
                  { title: 'ISO 27001', desc: 'Certified information security management.' },
                  { title: 'SOC 2 Type II', desc: 'Verified trust and operational security.' },
                  { title: 'GDPR / CCPA', desc: 'Global data privacy and rights compliance.' },
                  { title: 'AES-256', desc: 'Military-grade encryption for all data.' }
                ].map(item => (
                  <div key={item.title}>
                    <div style={{ fontSize: 14, fontWeight: 900, color: 'white', marginBottom: 8 }}>{item.title}</div>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.03)', padding: 60, borderRadius: 32, border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 40px 80px -20px rgba(0, 0, 0, 0.4)',
              position: 'relative', overflow: 'hidden'
            }}>
              <div style={{ position: 'relative', zIndex: 2 }}>
                <div style={{ fontSize: 48, marginBottom: 24 }}>🛡️</div>
                <h3 style={{ fontSize: 24, fontWeight: 800, color: 'white', marginBottom: 16 }}>Encryption by Default</h3>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 15, lineHeight: 1.6, marginBottom: 32 }}>
                  Every bit of data that flows through TRIVEDA is encrypted both in transit and at rest, using hardware-backed security modules.
                </p>
                <button style={{
                  background: 'white', color: 'black', padding: '16px 32px', borderRadius: 8, border: 'none',
                  fontSize: 13, fontWeight: 800, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: 1
                }}>View Security Whitepaper</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shadow Coaching Section - Upgraded */}
      <section style={{ padding: '180px 0', background: 'white', color: '#0f172a', position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'url("https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&q=80&w=2069")',
          backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.02, zIndex: 0
        }} />
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 40px', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 120, alignItems: 'center' }}>
            <div className="hero-animate">
              <div style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', opacity: 0.4, letterSpacing: 4, textTransform: 'uppercase', marginBottom: 32 }}>Autonomous Support</div>
              <h2 style={{ fontSize: 'clamp(40px, 6vw, 64px)', fontWeight: 900, color: '#0f172a', lineHeight: 1, marginBottom: 40, letterSpacing: '-0.05em', fontFamily: 'Outfit, sans-serif' }}>
                Shadow Coaching. <br />
                <span style={{ opacity: 0.3 }}>Human Augmentation.</span>
              </h2>
              <p style={{ fontSize: 20, color: '#64748b', lineHeight: 1.8, marginBottom: 48, maxWidth: 600 }}>
                TRIVEDA provides real-time, bias-free intelligence during live interactions, transforming standard interviews into data-driven decision modules.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
                {[
                  { title: 'Bias Detection', desc: 'Instant correction of unconscious patterns.' },
                  { title: 'Sentiment Analysis', desc: 'Real-time candidate engagement tracking.' },
                  { title: 'Dynamic Logic', desc: 'Question sets that evolve based on data.' },
                  { title: 'Global Benchmarks', desc: 'Alignment with worldwide competency.' }
                ].map((item, idx) => (
                  <div key={idx}>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#0f172a', marginBottom: 8 }}>{item.title}</div>
                    <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ position: 'relative' }}>
              <div style={{
                aspectRatio: '1', borderRadius: '40px', background: '#f8fafc', border: '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                boxShadow: '0 40px 100px -20px rgba(15, 23, 42, 0.05)', position: 'relative'
              }}>
                <img
                  src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&q=80&w=2069"
                  alt="Active Analysis"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }}
                />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent, rgba(15, 23, 42, 0.4))' }} />
                <div style={{
                  position: 'absolute', width: '80%', height: '80%', border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '32px', animation: 'pulse 4s infinite'
                }} />
              </div>
              <div style={{
                position: 'absolute', top: -20, right: -20, padding: '16px 24px', background: 'white',
                borderRadius: 12, boxShadow: '0 20px 40px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0',
                fontSize: 11, fontWeight: 900, color: '#0f172a', letterSpacing: 1, zIndex: 2
              }}>ACTIVE ANALYSIS</div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section - Color Matched to Header */}
      <section id="stats" style={{ padding: '100px 24px', background: '#0f172a', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 40 }}>
          {[
            { label: 'Cloud Microservices', value: '1,420+' },
            { label: 'Global Data Centers', value: '24' },
            { label: 'Threats Intercepted', value: '8.4M' },
            { label: 'Fortune 500 Clients', value: '184' },
          ].map(stat => (
            <div key={stat.label} style={{ textAlign: 'center', flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 56, fontWeight: 900, color: 'white', fontFamily: 'Outfit', letterSpacing: '-0.03em', marginBottom: 8 }}>{stat.value}</div>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1.5 }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Ecosystem Integration */}
      <section style={{ padding: '120px 0', background: 'white', borderTop: '1px solid #f1f5f9' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', opacity: 0.5, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 24 }}>Seamless Connectivity</div>
            <h2 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'Outfit, sans-serif' }}>Integrated with your existing stack.</h2>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 80, opacity: 0.4, flexWrap: 'wrap' }}>
            {['SAP SuccessFactors', 'Workday', 'Oracle HCM', 'Greenhouse', 'Lever', 'Microsoft 365'].map(partner => (
              <div key={partner} style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: -0.5 }}>{partner}</div>
            ))}
          </div>
        </div>
      </section>



      {/* Dynamic CTA Section */}
      <section style={{ padding: '150px 24px', background: 'white' }}>
        <div className="cta-container" style={{
          maxWidth: 1200, margin: '0 auto', padding: '120px 60px', textAlign: 'center',
          borderRadius: '32px',
          background: 'url("https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&q=80&w=2069")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 40px 100px -20px rgba(15, 23, 42, 0.4)'
        }}>
          {/* Professional Overlay */}
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.85)', zIndex: 1 }} />

          <div style={{ position: 'relative', zIndex: 2 }}>
            <h2 style={{ fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: 900, marginBottom: 24, color: 'white', letterSpacing: '-0.04em', fontFamily: 'Outfit, sans-serif' }}>Scale your intelligence.</h2>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 20, maxWidth: 700, margin: '0 auto 48px', lineHeight: 1.7, fontWeight: 500 }}>
              Join the world\'s most advanced organizations in the shift toward autonomous workforce management.
            </p>
            <div style={{ display: 'flex', gap: 20, justifyContent: 'center' }}>
              <button className="btn" style={{
                background: 'white', color: 'black', padding: '22px 64px', fontSize: 14, fontWeight: 900, borderRadius: 12, cursor: 'pointer',
                boxShadow: '0 10px 20px rgba(255,255,255,0.2)', transition: 'all 0.3s ease',
                textTransform: 'uppercase', letterSpacing: 1.5
              }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'} onClick={() => navigate('/login')}>
                Get a Demo
              </button>
              <button className="btn" style={{
                background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', padding: '22px 64px', fontSize: 14, fontWeight: 900, borderRadius: 12, cursor: 'pointer',
                backdropFilter: 'blur(10px)', transition: 'all 0.3s ease',
                textTransform: 'uppercase', letterSpacing: 1.5
              }} onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'} onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onClick={() => window.open('https://docs.triveda.ai', '_blank')}>
                Contact Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Enterprise Footer */}
      <footer style={{ padding: '120px 40px 60px', background: '#0f172a', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1fr 1fr 1fr', gap: 64, marginBottom: 80 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
                <div style={{ background: 'white', color: 'black', borderRadius: 4, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900 }}>T</div>
                <span style={{ color: 'white', fontSize: 22, fontWeight: 800, letterSpacing: '-0.5px' }}>TRIVEDA</span>
              </div>
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 15, lineHeight: 1.8, maxWidth: 320, marginBottom: 32 }}>
                The world\'s first autonomous intelligence layer for global enterprise workforce management. Built for scale, security, and ethics.
              </p>
              <div style={{ display: 'flex', gap: 20 }}>
                {['LinkedIn', 'Twitter', 'GitHub'].map(social => (
                  <span key={social} style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: 1 }}>{social}</span>
                ))}
              </div>
            </div>

            {[
              {
                title: 'Platform',
                links: ['Solutions', 'Intelligence', 'Security', 'Pricing']
              },
              {
                title: 'Company',
                links: ['About Us', 'Careers', 'Newsroom', 'Contact']
              },
              {
                title: 'Resources',
                links: ['Documentation', 'API Reference', 'Community', 'Support']
              },
              {
                title: 'Legal',
                links: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'Security']
              }
            ].map(group => (
              <div key={group.title}>
                <h4 style={{ fontSize: 13, fontWeight: 900, color: 'white', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 32 }}>{group.title}</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {group.links.map(link => (
                    <span
                      key={link}
                      style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', cursor: 'pointer', transition: 'color 0.2s' }}
                      onMouseOver={e => e.currentTarget.style.color = 'white'}
                      onMouseOut={e => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}
                    >
                      {link}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div style={{ paddingTop: 40, borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)', fontWeight: 600 }}>© 2025 TRIVEDA GLOBAL · ARCHITECTING THE FUTURE</div>
            <div style={{ display: 'flex', gap: 32, fontSize: 13, color: 'rgba(255,255,255,0.3)', fontWeight: 600 }}>
              <span>EN-US</span>
              <span>SYSTEM STATUS: OPERATIONAL</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
