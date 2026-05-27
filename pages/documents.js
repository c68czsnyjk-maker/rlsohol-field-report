import Head from 'next/head'
import Link from 'next/link'

const folders = [
  { name: 'Plans & drawings', icon: '📐', desc: 'Architectural and structural plans' },
  { name: 'Daily reports', icon: '📋', desc: 'Archived PDF reports' },
  { name: 'Contracts', icon: '📄', desc: 'Subcontractor agreements' },
  { name: 'Safety docs', icon: '🦺', desc: 'Safety plans, MSDS sheets' },
  { name: 'Submittals', icon: '📊', desc: 'Material and equipment submittals' },
  { name: 'Photos', icon: '📷', desc: 'Site progress photos' },
]

const s = {
  page: { minHeight: '100vh', background: '#f8f7f4', maxWidth: 520, margin: '0 auto', padding: '0 16px 80px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0 14px', borderBottom: '1px solid #e5e2dc', marginBottom: 20 },
  wordmark: { fontSize: 22, fontWeight: 700, fontStyle: 'italic', letterSpacing: '-0.02em' },
  sub: { fontSize: 9, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#888', marginTop: 1 },
  back: { fontSize: 13, color: '#888', textDecoration: 'none' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  card: { background: '#fff', border: '1px solid #e5e2dc', borderRadius: 12, padding: '20px 16px', textAlign: 'center', cursor: 'pointer' },
  icon: { fontSize: 28, marginBottom: 8 },
  name: { fontWeight: 500, fontSize: 13 },
  desc: { fontSize: 11, color: '#888', marginTop: 3 },
  notice: { marginTop: 16, padding: '12px 14px', background: '#fff', border: '1px solid #e5e2dc', borderLeft: '3px solid #1a1a1a', borderRadius: 8, fontSize: 12, color: '#666', lineHeight: 1.6 },
}

export default function Documents() {
  return (
    <>
      <Head><title>Documents — R.L. Sohol</title></Head>
      <div style={s.page}>
        <div style={s.header}>
          <div><div style={s.wordmark}>R.L. Sohol</div><div style={s.sub}>General Contractor, Inc.</div></div>
          <Link href="/dashboard" style={s.back}>← Back</Link>
        </div>
        <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 4 }}>Documents & files</div>
        <div style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>GAVC Renovations 2026</div>
        <div style={s.grid}>
          {folders.map(f => (
            <div key={f.name} style={s.card}>
              <div style={s.icon}>{f.icon}</div>
              <div style={s.name}>{f.name}</div>
              <div style={s.desc}>{f.desc}</div>
            </div>
          ))}
        </div>
        <div style={s.notice}>
          📎 File storage connects to <strong>Microsoft 365 / SharePoint</strong> once your admin credentials are set up. All your existing folder structure will map here automatically.
        </div>
        <div style={{ marginTop: 24, textAlign: 'center', fontSize: 11, color: '#aaa' }}>
          R.L. Sohol General Contractor, Inc. · 815-436-1177 · www.rlsohol.com
        </div>
      </div>
    </>
  )
}
