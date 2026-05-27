import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import Head from 'next/head'
import Link from 'next/link'

export default function Dashboard() {
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [projects, setProjects] = useState([])
  const [stats, setStats] = useState({ total: 0, week: 0, issues: 0 })
  const [loading, setLoading] = useState(true)
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(prof)
      const { data: projs } = await supabase.from('projects').select('*').order('created_at', { ascending: false })
      setProjects(projs || [])
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      const { data: reports } = await supabase.from('daily_reports').select('id, date, delays_issues')
      if (reports) {
        setStats({
          total: reports.length,
          week: reports.filter(r => r.date >= weekAgo).length,
          issues: reports.filter(r => r.delays_issues && r.delays_issues.trim()).length,
        })
      }
      setLoading(false)
    }
    load()
  }, [])

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f8f7f4', color:'#888', fontSize:14 }}>
      Loading...
    </div>
  )

  return (
    <>
      <Head><title>R.L. Sohol — Field Report</title></Head>
      <div style={{ minHeight:'100vh', background:'#f8f7f4', maxWidth:520, margin:'0 auto', paddingBottom:100 }}>

        {/* Header */}
        <div style={{ background:'#1a1a1a', color:'#fff', padding:'16px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div>
            <div style={{ fontWeight:700, fontStyle:'italic', fontSize:22, letterSpacing:'-0.02em' }}>R.L. Sohol</div>
            <div style={{ fontSize:9, letterSpacing:'0.18em', textTransform:'uppercase', color:'#aaa', marginTop:1 }}>General Contractor, Inc.</div>
          </div>
          <button onClick={signOut} style={{ background:'rgba(255,255,255,0.1)', border:'none', color:'#fff', borderRadius:8, padding:'6px 12px', cursor:'pointer', fontSize:12 }}>Sign out</button>
        </div>

        <div style={{ padding:'16px' }}>
          {/* Greeting */}
          <div style={{ marginBottom:16 }}>
            <div style={{ fontWeight:700, fontSize:20, marginBottom:2 }}>Good morning{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}!</div>
            <div style={{ fontSize:13, color:'#888' }}>{today} · {profile?.role}</div>
          </div>

          {/* Project cards */}
          {projects.map(p => (
            <div key={p.id} style={{ background:'#fff', border:'1px solid #e5e2dc', borderLeft:'3px solid #1a1a1a', borderRadius:12, padding:'16px', marginBottom:12 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:16, marginBottom:2 }}>{p.name}</div>
                  <div style={{ fontSize:12, color:'#888' }}>📍 {p.location}</div>
                </div>
                <span style={{ fontSize:11, background:'#1a1a1a', color:'#fff', padding:'3px 8px', borderRadius:20, fontWeight:500 }}>{p.status}</span>
              </div>
              <div style={{ fontSize:12, color:'#888', marginBottom:10 }}>Phase: <span style={{ color:'#1a1a1a', fontWeight:500 }}>{p.phase}</span></div>
              <div style={{ background:'#f0ede8', borderRadius:4, height:6, overflow:'hidden', marginBottom:4 }}>
                <div style={{ height:'100%', background:'#1a1a1a', borderRadius:4, width:`${p.progress}%` }} />
              </div>
              <div style={{ fontSize:11, color:'#888' }}>{p.progress}% complete</div>
            </div>
          ))}

          {/* Stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:20 }}>
            {[['Reports', stats.total], ['This week', stats.week], ['Open issues', stats.issues]].map(([label, val]) => (
              <div key={label} style={{ background:'#fff', border:'1px solid #e5e2dc', borderRadius:10, padding:'14px 10px', textAlign:'center' }}>
                <div style={{ fontSize:24, fontWeight:600 }}>{val}</div>
                <div style={{ fontSize:11, color:'#888', marginTop:2 }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          <div style={{ display:'grid', gap:10 }}>
            {[
              { href:'/report/new', icon:'📋', label:'Daily log', desc:"File today's report", accent:true },
              { href:'/reports', icon:'📊', label:'Report history', desc:'Browse all submitted reports' },
              { href:'/documents', icon:'📁', label:'Documents & files', desc:'Plans, contracts, safety docs' },
              ...(profile?.role === 'Project Manager' ? [{ href:'/admin', icon:'⚙️', label:'PM Dashboard', desc:'All reports, all supers', pm:true }] : []),
            ].map(item => (
              <Link key={item.href} href={item.href} style={{ background: item.accent ? '#1a1a1a' : '#fff', border:`1px solid ${item.accent ? '#1a1a1a' : '#e5e2dc'}`, borderRadius:12, padding:'16px', display:'flex', alignItems:'center', gap:14, textDecoration:'none', color: item.accent ? '#fff' : '#1a1a1a' }}>
                <div style={{ width:42, height:42, background: item.accent ? 'rgba(255,255,255,0.15)' : '#f8f7f4', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>{item.icon}</div>
                <div>
                  <div style={{ fontWeight:600, fontSize:15 }}>{item.label}</div>
                  <div style={{ fontSize:12, color: item.accent ? 'rgba(255,255,255,0.7)' : '#888', marginTop:2 }}>{item.desc}</div>
                </div>
                <span style={{ marginLeft:'auto', opacity:0.4, fontSize:18 }}>›</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom nav */}
        <div style={{ position:'fixed', bottom:0, left:'50%', transform:'translateX(-50%)', width:'100%', maxWidth:520, background:'#fff', borderTop:'1px solid #e5e2dc', display:'flex', justifyContent:'space-around', padding:'10px 0 20px' }}>
          {[
            { href:'/dashboard', icon:'🏠', label:'Home' },
            { href:'/report/new', icon:'📋', label:'Daily Log' },
            { href:'/reports', icon:'📊', label:'Reports' },
            { href:'/documents', icon:'📁', label:'Files' },
          ].map(nav => (
            <Link key={nav.href} href={nav.href} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:3, textDecoration:'none', color:'#888', padding:'4px 12px' }}>
              <span style={{ fontSize:22 }}>{nav.icon}</span>
              <span style={{ fontSize:10, fontWeight:600, letterSpacing:'0.04em' }}>{nav.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
