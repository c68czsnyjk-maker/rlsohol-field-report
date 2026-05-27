import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import Head from 'next/head'
import Link from 'next/link'

const s = {
  page: { minHeight: '100vh', background: '#f8f7f4', maxWidth: 520, margin: '0 auto', padding: '0 16px 80px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0 14px', borderBottom: '1px solid #e5e2dc', marginBottom: 20 },
  wordmark: { fontSize: 22, fontWeight: 700, fontStyle: 'italic', letterSpacing: '-0.02em' },
  sub: { fontSize: 9, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#888', marginTop: 1 },
  back: { fontSize: 13, color: '#888', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' },
  card: { background: '#fff', border: '1px solid #e5e2dc', borderRadius: 12, padding: '14px 16px', marginBottom: 10, cursor: 'pointer', textDecoration: 'none', display: 'block', color: '#1a1a1a' },
  date: { fontWeight: 600, fontSize: 14, marginBottom: 3 },
  meta: { fontSize: 12, color: '#888', marginBottom: 8 },
  preview: { fontSize: 13, color: '#666', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  tag: { display: 'inline-block', fontSize: 11, padding: '2px 8px', borderRadius: 20, fontWeight: 500 },
  empty: { textAlign: 'center', padding: '48px 0', color: '#888', fontSize: 14 },
  detail: { background: '#fff', border: '1px solid #e5e2dc', borderRadius: 12, padding: '16px', marginBottom: 12 },
  detailLabel: { fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#888', marginBottom: 8 },
  detailText: { fontSize: 14, lineHeight: 1.6 },
}

function badge(r) {
  if (r.safety_incident && r.safety_incident !== 'None')
    return <span style={{ ...s.tag, background: '#fef2f2', color: '#991b1b' }}>{r.safety_incident}</span>
  if (r.delays_issues && r.delays_issues.trim())
    return <span style={{ ...s.tag, background: '#fffbeb', color: '#92400e' }}>Issues noted</span>
  return <span style={{ ...s.tag, background: '#f0fdf4', color: '#166534' }}>Clear</span>
}

export default function Reports() {
  const router = useRouter()
  const [reports, setReports] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/'); return }
      const { data } = await supabase.from('daily_reports').select('*, projects(name)').order('date', { ascending: false })
      setReports(data || [])
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888' }}>Loading...</div>

  return (
    <>
      <Head><title>Reports — R.L. Sohol</title></Head>
      <div style={s.page}>
        <div style={s.header}>
          <div><div style={s.wordmark}>R.L. Sohol</div><div style={s.sub}>General Contractor, Inc.</div></div>
          <Link href="/dashboard" style={s.back}>← Back</Link>
        </div>

        {!selected ? (
          <>
            <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 4 }}>Report history</div>
            <div style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>{reports.length} report{reports.length !== 1 ? 's' : ''} filed</div>
            {reports.length === 0 && <div style={s.empty}>No reports yet.<br />File your first daily report to get started.</div>}
            {reports.map(r => (
              <div key={r.id} style={s.card} onClick={() => setSelected(r)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div>
                    <div style={s.date}>{r.date}</div>
                    <div style={s.meta}>{r.superintendent_name} · Crew: {r.crew_count || '—'} · {r.weather || '—'}</div>
                  </div>
                  {badge(r)}
                </div>
                <div style={s.preview}>{r.work_completed?.substring(0, 90)}{r.work_completed?.length > 90 ? '...' : ''}</div>
              </div>
            ))}
          </>
        ) : (
          <>
            <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: '#888', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}>← All reports</button>
            <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 2 }}>{selected.date}</div>
            <div style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>{selected.superintendent_name} · {selected.projects?.name}</div>
            {selected.safety_incident !== 'None' && (
              <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 14px', marginBottom: 12, fontSize: 13, color: '#991b1b' }}>⚠️ Safety incident: {selected.safety_incident}</div>
            )}
            <div style={s.detail}>
              <table style={{ width: '100%', fontSize: 13 }}>
                {[['Weather', selected.weather], ['Condition', selected.site_condition], ['Temp', (selected.temp_high || selected.temp_low) ? `${selected.temp_high || '—'}°F high / ${selected.temp_low || '—'}°F low` : null], ['Crew', selected.crew_count], ['Subcontractors', selected.subcontractors]].filter(([, v]) => v).map(([l, v]) => (
                  <tr key={l}><td style={{ color: '#888', paddingRight: 16, paddingBottom: 6, verticalAlign: 'top', whiteSpace: 'nowrap' }}>{l}</td><td style={{ paddingBottom: 6 }}>{String(v).replace(/\n/g, ', ')}</td></tr>
                ))}
              </table>
            </div>
            {[['Work completed', selected.work_completed], ['Materials delivered', selected.materials_delivered], ['Delays & issues', selected.delays_issues], ['Safety notes', selected.safety_notes], ['General notes', selected.general_notes]].filter(([, v]) => v && v.trim()).map(([label, val]) => (
              <div key={label} style={{ ...s.detail, ...(label === 'Delays & issues' ? { borderLeft: '3px solid #f59e0b' } : {}) }}>
                <div style={s.detailLabel}>{label}</div>
                <div style={s.detailText}>{val.split('\n').map((line, i) => <span key={i}>{line}<br /></span>)}</div>
              </div>
            ))}
            <div style={{ fontSize: 11, color: '#aaa', marginTop: 4, marginBottom: 32 }}>Submitted {new Date(selected.submitted_at).toLocaleString()}</div>
          </>
        )}
      </div>
    </>
  )
}
