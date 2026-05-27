import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import Head from 'next/head'
import Link from 'next/link'

export default function AdminDashboard() {
  const router = useRouter()
  const [reports, setReports] = useState([])
  const [supers, setSupers] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [unlocking, setUnlocking] = useState(null)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/'); return }
      const { data: prof } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
      if (prof?.role !== 'Project Manager') { router.push('/dashboard'); return }
      const { data: rpts } = await supabase.from('daily_reports').select('*, projects(name)').order('date', { ascending: false })
      setReports(rpts || [])
      const { data: profs } = await supabase.from('profiles').select('*')
      setSupers(profs || [])
      setLoading(false)
    }
    load()
  }, [])

  async function unlockReport(id) {
    setUnlocking(id)
    await supabase.from('daily_reports').update({ completed: false }).eq('id', id)
    setReports(r => r.map(x => x.id === id ? { ...x, completed: false } : x))
    setUnlocking(null)
  }

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const thisWeek = reports.filter(r => r.date >= weekAgo).length
  const openIssues = reports.filter(r => r.delays_issues?.trim()).length
  const safetyEvents = reports.filter(r => r.safety_incident && r.safety_incident !== 'None').length
  const completed = reports.filter(r => r.completed).length

  const filtered = filter === 'all' ? reports
    : filter === 'issues' ? reports.filter(r => r.delays_issues?.trim())
    : filter === 'safety' ? reports.filter(r => r.safety_incident !== 'None')
    : filter === 'open' ? reports.filter(r => !r.completed)
    : reports.filter(r => r.superintendent_name === filter)

  if (loading) return <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', color:'#888' }}>Loading...</div>

  return (
    <>
      <Head><title>PM Dashboard — R.L. Sohol</title></Head>
      <div style={{ minHeight:'100vh', background:'#f8f7f4', maxWidth:560, margin:'0 auto', paddingBottom:40 }}>

        <div style={{ background:'#1a1a1a', color:'#fff', padding:'16px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div>
            <div style={{ fontWeight:700, fontStyle:'italic', fontSize:20, letterSpacing:'-0.02em' }}>R.L. Sohol</div>
            <div style={{ fontSize:9, letterSpacing:'0.18em', textTransform:'uppercase', color:'#aaa' }}>PM Dashboard</div>
          </div>
          <Link href="/dashboard" style={{ color:'#aaa', fontSize:13, textDecoration:'none' }}>← Home</Link>
        </div>

        <div style={{ padding:'16px' }}>
          <div style={{ fontWeight:700, fontSize:20, marginBottom:4 }}>All Reports</div>
          <div style={{ fontSize:13, color:'#888', marginBottom:16 }}>GAVC Renovations 2026 · {supers.length} team member{supers.length !== 1 ? 's' : ''}</div>

          {/* Stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8, marginBottom:20 }}>
            {[['Total', reports.length, ''], ['This week', thisWeek, ''], ['Issues', openIssues, openIssues > 0 ? '#f59e0b' : ''], ['Safety', safetyEvents, safetyEvents > 0 ? '#ef4444' : '']].map(([lbl, val, color]) => (
              <div key={lbl} style={{ background:'#fff', border:`1px solid ${color || '#e5e2dc'}`, borderRadius:10, padding:'12px 8px', textAlign:'center' }}>
                <div style={{ fontSize:22, fontWeight:600, color: color || '#1a1a1a' }}>{val}</div>
                <div style={{ fontSize:10, color:'#888', marginTop:2 }}>{lbl}</div>
              </div>
            ))}
          </div>

          {/* Team */}
          <div style={{ fontWeight:600, fontSize:14, marginBottom:10, paddingBottom:8, borderBottom:'1px solid #e5e2dc' }}>Team</div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:20 }}>
            {supers.map(p => (
              <div key={p.id} style={{ background:'#fff', border:'1px solid #e5e2dc', borderRadius:8, padding:'6px 12px', fontSize:13 }}>
                <span style={{ fontWeight:500 }}>{p.full_name}</span>
                <span style={{ color:'#888', marginLeft:6, fontSize:11 }}>{p.role}</span>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div style={{ fontWeight:600, fontSize:14, marginBottom:10, paddingBottom:8, borderBottom:'1px solid #e5e2dc' }}>Reports</div>
          <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
            {[['all','All'],['open','Drafts'],['issues','⚠️ Issues'],['safety','🦺 Safety'],...new Set(reports.map(r => r.superintendent_name).filter(Boolean))].map(f => {
              const id = Array.isArray(f) ? f[0] : f
              const label = Array.isArray(f) ? f[1] : f.split(' ')[0]
              return (
                <button key={id} onClick={() => setFilter(id)}
                  style={{ padding:'5px 12px', borderRadius:20, border:`1px solid ${filter === id ? '#1a1a1a' : '#e5e2dc'}`, background: filter === id ? '#1a1a1a' : '#fff', cursor:'pointer', fontSize:12, color: filter === id ? '#fff' : '#666' }}>
                  {label}
                </button>
              )
            })}
          </div>

          {filtered.length === 0 && <div style={{ textAlign:'center', padding:32, color:'#888', fontSize:14 }}>No reports match this filter.</div>}
          {filtered.map(r => (
            <div key={r.id} style={{ background:'#fff', border:'1px solid #e5e2dc', borderRadius:10, padding:'14px', marginBottom:10 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
                <div>
                  <span style={{ fontWeight:600, fontSize:14 }}>{r.date}</span>
                  <span style={{ color:'#888', fontSize:12, marginLeft:8 }}>{r.superintendent_name}</span>
                </div>
                <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                  {r.completed
                    ? <span style={{ fontSize:11, background:'#f0fdf4', color:'#166534', padding:'2px 8px', borderRadius:20, fontWeight:500 }}>🔒 Completed</span>
                    : <span style={{ fontSize:11, background:'#fffbeb', color:'#92400e', padding:'2px 8px', borderRadius:20 }}>Draft</span>}
                  {r.safety_incident && r.safety_incident !== 'None' && <span style={{ fontSize:11, background:'#fef2f2', color:'#991b1b', padding:'2px 8px', borderRadius:20 }}>🦺 {r.safety_incident}</span>}
                </div>
              </div>
              <div style={{ fontSize:12, color:'#aaa', marginBottom:6 }}>{r.projects?.name} · Crew: {r.crew_count || '—'} · {r.weather || '—'}</div>
              <div style={{ fontSize:13, color:'#555', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', marginBottom: r.completed ? 10 : 0 }}>
                {r.work_completed?.substring(0,100)}{r.work_completed?.length > 100 ? '...' : ''}
              </div>
              {r.completed && (
                <button onClick={() => unlockReport(r.id)} disabled={unlocking === r.id}
                  style={{ marginTop:8, background:'none', border:'1px solid #e5e2dc', borderRadius:6, padding:'5px 12px', fontSize:12, cursor:'pointer', color:'#666' }}>
                  {unlocking === r.id ? 'Unlocking...' : '🔓 Unlock report'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
