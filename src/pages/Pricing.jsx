import { useState, useEffect } from 'react'

export default function Pricing() {
  const [features, setFeatures] = useState([])
  const [selectedFeatures, setSelectedFeatures] = useState([])
  const [userCount, setUserCount] = useState(50)
  const [balance, setBalance] = useState(0)
  const user = JSON.parse(localStorage.getItem('triveda_user') || '{}')
  const apiBase = `http://${window.location.hostname}:5000`

  useEffect(() => {
    fetch(`${apiBase}/api/v1/billing/features`)
      .then(res => res.json())
      .then(data => setFeatures(data))
      .catch(console.error)

    if (user.email) {
      fetch(`${apiBase}/api/v1/billing/balance/${user.email}`)
        .then(res => res.json())
        .then(data => {
          setBalance(data.credits)
          setSelectedFeatures(data.active_features || [])
        })
        .catch(console.error)
    }
  }, [apiBase, user.email])

  const toggleFeature = (id) => {
    const isSelected = selectedFeatures.includes(id)
    fetch(`${apiBase}/api/v1/billing/features/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, feature_id: id, active: !isSelected })
    })
    .then(res => res.json())
    .then(data => setSelectedFeatures(data.active_features))
    .catch(console.error)
  }

  const handlePayment = async () => {
    const amountCredits = 500 // Example: Buy 500 credits
    const amountINR = 5000 // Rs. 5000

    try {
      // 1. Create order on backend
      const orderRes = await fetch(`${apiBase}/api/v1/billing/razorpay/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amountINR * 100 }) // Amount in paisa
      })
      const order = await orderRes.json()

      // 2. Open Razorpay Checkout
      const options = {
        key: 'rzp_test_TRIVEDA_key', // Should come from env in real app
        amount: order.amount,
        currency: order.currency,
        name: 'TRIVEDA Enterprise',
        description: `Top-up ${amountCredits} Credits`,
        order_id: order.id,
        handler: async function (response) {
          // 3. Verify payment on backend
          const verifyRes = await fetch(`${apiBase}/api/v1/billing/razorpay/verify-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              email: user.email,
              amount_credits: amountCredits
            })
          })
          const verifyData = await verifyRes.json()
          if (verifyRes.ok) {
            setBalance(verifyData.new_balance)
            alert('Payment Successful! Credits added to your account.')
          } else {
            alert('Payment verification failed.')
          }
        },
        prefill: {
          name: user.full_name,
          email: user.email
        },
        theme: { color: '#0f172a' }
      }

      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch (err) {
      console.error(err)
      alert('Payment initialization failed.')
    }
  }

  const calculateTotalCredits = () => {
    return features
      .filter(f => selectedFeatures.includes(f.id))
      .reduce((acc, f) => acc + f.monthly_subscription_credits, 0)
  }

  const calculateTotalPrice = () => {
    // Mock price calculation based on user count and selected features
    const basePricePerUser = 50 // Rs. 50 per user
    const featurePremium = selectedFeatures.length * 500 // Rs. 500 per selected feature
    return (basePricePerUser * userCount) + featurePremium
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '80px 24px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 64 }}>
          <h1 style={{ fontSize: 48, fontWeight: 900, color: '#0f172a', marginBottom: 16 }}>Dynamic Pricing</h1>
          <p style={{ color: '#64748b', fontSize: 18 }}>Select the modules you need and scale as you grow. Pay only for what you use.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 40, alignItems: 'start' }}>
          {/* Feature Selection */}
          <div className="card" style={{ padding: 48, background: 'white', borderRadius: 32, border: '1px solid #e2e8f0', boxShadow: '0 20px 50px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 32 }}>Your Applications</h3>
            <p style={{ color: '#64748b', fontSize: 14, marginBottom: 32 }}>Which modules would you like to activate for your environment?</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 20, marginBottom: 48 }}>
              {features.map(f => {
                const isSelected = selectedFeatures.includes(f.id)
                return (
                  <div 
                    key={f.id} 
                    onClick={() => toggleFeature(f.id)}
                    style={{ 
                      aspectRatio: '1', 
                      borderRadius: 16, 
                      border: isSelected ? '2px solid var(--accent)' : '2px solid #f1f5f9',
                      background: isSelected ? 'var(--accent-soft)' : 'white',
                      display: 'flex', 
                      flexDirection: 'column',
                      alignItems: 'center', 
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      padding: 12,
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 8 }}>{f.id.includes('interview') ? '🤖' : f.id.includes('resume') ? '📄' : '🛡️'}</div>
                    <div style={{ fontSize: 10, fontWeight: 800, color: isSelected ? 'var(--accent)' : '#64748b', textTransform: 'uppercase' }}>{f.name}</div>
                  </div>
                )
              })}
            </div>

            <div style={{ marginBottom: 40 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>How many people work at your company?</label>
                <span style={{ fontSize: 18, fontWeight: 900, color: 'var(--accent)' }}>{userCount}</span>
              </div>
              <input 
                type="range" 
                min="1" 
                max="500" 
                value={userCount} 
                onChange={(e) => setUserCount(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
            </div>

            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>Total Price Per Month</div>
                <div style={{ fontSize: 32, fontWeight: 900, color: '#0f172a' }}>Rs. {calculateTotalPrice().toLocaleString()}</div>
              </div>
              <button className="btn btn-primary" style={{ padding: '16px 40px', fontWeight: 900 }}>INITIALIZE SUBSCRIPTION</button>
            </div>
          </div>

          {/* Credit System Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            <div className="card" style={{ padding: 40, background: 'var(--bg-primary)', border: '1px solid var(--accent)', borderRadius: 32, boxShadow: '0 20px 50px rgba(0,0,0,0.1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <h3 style={{ fontSize: 20, fontWeight: 900, color: 'white' }}>TRIVEDA Credits</h3>
                <div style={{ background: 'rgba(255,255,255,0.1)', padding: '6px 12px', borderRadius: 8, color: 'white', fontSize: 11, fontWeight: 800 }}>B2C ENABLED</div>
              </div>
              <div style={{ fontSize: 48, fontWeight: 900, color: 'white', marginBottom: 12 }}>{balance} <span style={{ fontSize: 16, opacity: 0.6 }}>CR</span></div>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, marginBottom: 32, lineHeight: 1.6 }}>
                Credits are consumed for on-demand features like Mock Interviews and Resume Parsing. 
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <button className="btn" onClick={handlePayment} style={{ background: 'white', color: 'black', fontWeight: 800, borderRadius: 12 }}>Top Up Credits</button>
                <button className="btn" style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', fontWeight: 800, borderRadius: 12 }}>Transaction Log</button>
              </div>
            </div>

            <div className="card" style={{ padding: 40, background: 'white', borderRadius: 32, border: '1px solid #e2e8f0' }}>
              <h4 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', marginBottom: 24 }}>Credit Consumption Rate</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {features.map(f => (
                  <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: '#f8fafc', borderRadius: 12 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{f.name}</span>
                    <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--accent)' }}>{f.credit_cost_per_use} CR / Use</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div style={{ background: 'var(--success-soft)', padding: 24, borderRadius: 24, border: '1px solid var(--success)', textAlign: 'center' }}>
              <div style={{ fontSize: 24, marginBottom: 8 }}>💎</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--success)', marginBottom: 4 }}>Enterprise Bundle Advantage</div>
              <p style={{ fontSize: 12, color: 'var(--success)', opacity: 0.8, margin: 0 }}>Save up to 40% with our high-volume annual credit commitment plans.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
