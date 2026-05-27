import { useState } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import Head from 'next/head'

const s = {
  page: { minHeight: '100vh', background: '#f8f7f4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' },
  logo: { textAlign: 'center', marginBottom: 32 },
  wordmark: { fontSize: 38, fontWeight: 700, fontStyle: 'italic', letterSpacing: '-0.02em', color: '#1a1a1a' },
  bar: { height: 3, background: '#1a1a1a', borderRadius: 2, margin: '6px 0' },
  sub: { fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#666' },
  card: { background: '#fff', border: '1px solid #e5e2dc', borderRadius: 12, padding: '28px 24px', width: '100%', maxWidth: 380 },
  project: { background: '#f8f7f4', border: '1px solid #e5e2dc', borderLeft: '3px solid #1a1a1a', borderRadius: 8, padding: '10px 14px', marginBottom: 24 },
  projLabel: { fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#888', marginBottom: 3 },
  projName: { fontWeight: 600, fontSize: 15 },
  projSub: { fontSize: 12, color: '#888', marginTop: 2 },
  label: { display: 'block', fontSize: 12, color: '#666', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' },
  input: { width: '100%', border: '1px solid #e5e2dc', borderRadius: 8, padding: '10px 12px', fontSize: 14, background: '#fff', outline: 'none', color: '#1a1a1a' },
  field: { marginBottom: 16 },
  btn: { width: '100%', background: '#1a1a1a', color: '#fff', border: 'none', borderRadius: 8, padding: '13px', fontSize: 15, cursor: 'pointer', fontWeight: 500, letterSpacing: '0.03em', marginTop: 4 },
  tabs: { display: 'flex', gap: 8, marginBottom: 20 },
  tab: { flex: 1, padding: '9px', border: '1px solid #e5e2dc', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 13, color: '#666' },
  tabActive: { flex: 1, padding: '9px', border: '1px solid #1a1a1a', borderRadius: 8, background: '#1a1a1a', cursor: 'pointer', fontSize: 13, color: '#fff' },
  error: { background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: '#991b1b', marginBottom: 16 },
  footer: { marginTop: 24, fontSize: 11, color: '#aaa', textAlign: 'center' },
}

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin() {
    setError(''); setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    router.push('/dashboard')
  }

  async function handleSignup() {
    setError('')
    if (!name || !role) { setError('Please enter your name and select a role'); return }
    setLoading(true)
    const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
    if (signUpError) { setError(signUpError.message); setLoading(false); return }
    if (data.user) {
      await supabase.from('profiles').insert({ id: data.user.id, full_name: name, role })
    }
    setError('Account created! Check your email to confirm, then log in.')
    setLoading(false)
  }

  return (
    <>
      <Head><title>R.L. Sohol — Field Report</title></Head>
      <div style={s.page}>
        <div style={s.logo}>
          <div style={s.wordmark}>R.L. Sohol</div>
          <div style={s.bar} />
          <div style={s.sub}>General Contractor, Inc.</div>
          <div style={{ fontSize: 13, color: '#888', marginTop: 12 }}>Field Report System</div>
        </div>

        <div style={s.card}>
          <div style={s.project}>
            <div style={s.projLabel}>Active project</div>
            <div style={s.projName}>GAVC Renovations 2026</div>
            <div style={s.projSub}>Plainfield, IL</div>
          </div>

          <div style={s.tabs}>
            <button style={mode === 'login' ? s.tabActive : s.tab} onClick={() => { setMode('login'); setError('') }}>Sign in</button>
            <button style={mode === 'signup' ? s.tabActive : s.tab} onClick={() => { setMode('signup'); setError('') }}>Create account</button>
          </div>

          {error && <div style={s.error}>{error}</div>}

          {mode === 'signup' && (
            <>
              <div style={s.field}>
                <label style={s.label}>Full name</label>
                <input style={s.input} placeholder="e.g. Mike Mueller" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Role</label>
                <select style={s.input} value={role} onChange={e => setRole(e.target.value)}>
                  <option value="">Select role</option>
                  <option>Project Manager</option>
                  <option>Superintendent</option>
                  <option>Assistant Superintendent</option>
                  <option>Safety Officer</option>
                  <option>Foreman</option>
                </select>
              </div>
            </>
          )}

          <div style={s.field}>
            <label style={s.label}>Email</label>
            <input style={s.input} type="email" placeholder="you@rlsohol.com" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div style={s.field}>
            <label style={s.label}>Password</label>
            <input style={s.input} type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (mode === 'login' ? handleLogin() : handleSignup())} />
          </div>

          <button style={{ ...s.btn, opacity: loading ? 0.6 : 1 }}
            onClick={mode === 'login' ? handleLogin : handleSignup}
            disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Enter job site →' : 'Create account →'}
          </button>
        </div>

        <div style={s.footer}>815-436-1177 · www.rlsohol.com</div>
      </div>
    </>
  )
}
