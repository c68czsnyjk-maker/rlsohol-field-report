import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../../lib/supabase'
import Head from 'next/head'
import Link from 'next/link'

const WEATHER_MAP = {
  0:'Sunny',1:'Sunny',2:'Partly cloudy',3:'Overcast',
  45:'Foggy',48:'Foggy',51:'Light rain',53:'Light rain',55:'Heavy rain',
  61:'Light rain',63:'Light rain',65:'Heavy rain',71:'Snow',73:'Snow',75:'Snow',
  80:'Light rain',81:'Light rain',82:'Heavy rain',95:'Windy',96:'Windy',99:'Windy',
}
const WEATHER_ICON = {'Sunny':'☀️','Partly cloudy':'⛅','Overcast':'☁️','Foggy':'🌫️','Light rain':'🌧️','Heavy rain':'⛈️','Snow':'❄️','Windy':'💨'}

function dateStr(d) { return d.toISOString().split('T')[0] }
function addDays(str, n) {
  const d = new Date(str + 'T12:00:00'); d.setDate(d.getDate() + n); return dateStr(d)
}
function fmtDate(str) {
  const d = new Date(str + 'T12:00:00')
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}

export default function DailyLog() {
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const [date, setDate] = useState(dateStr(new Date()))
  const [existingReport, setExistingReport] = useState(null)
  const [locked, setLocked] = useState(false)
  const [openSection, setOpenSection] = useState('weather')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [weatherStatus, setWeatherStatus] = useState('loading')
  const [weatherData, setWeatherData] = useState(null)
  const [photos, setPhotos] = useState([])
  const [form, setForm] = useState({
    weather: '', site_condition: '', temp_high: '', temp_low: '',
    crew_count: '', subcontractors: '', work_completed: '',
    materials_delivered: '', delays_issues: '',
    safety_incident: 'None', safety_notes: '', general_notes: '',
  })

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
      setProfile(prof)
      const { data: projs } = await supabase.from('projects').select('*').eq('status', 'Active')
      setProjects(projs || [])
      if (projs && projs.length === 1) setProjectId(projs[0].id)
    }
    load()
    fetchWeather()
  }, [])

  useEffect(() => { if (projectId && date) loadReport() }, [projectId, date])

  async function loadReport() {
    const { data } = await supabase.from('daily_reports')
      .select('*').eq('project_id', projectId).eq('date', date).maybeSingle()
    if (data) {
      setExistingReport(data)
      setLocked(data.completed || false)
      setForm({
        weather: data.weather || '', site_condition: data.site_condition || '',
        temp_high: data.temp_high || '', temp_low: data.temp_low || '',
        crew_count: data.crew_count || '', subcontractors: data.subcontractors || '',
        work_completed: data.work_completed || '', materials_delivered: data.materials_delivered || '',
        delays_issues: data.delays_issues || '', safety_incident: data.safety_incident || 'None',
        safety_notes: data.safety_notes || '', general_notes: data.general_notes || '',
      })
      if (data.photos) {
        try { setPhotos(JSON.parse(data.photos).map(p => ({ ...p, preview: p.url }))) } catch {}
      }
    } else {
      setExistingReport(null)
      setLocked(false)
      setForm({ weather: weatherData?.condition || '', site_condition: '',
        temp_high: weatherData?.tempHigh || '', temp_low: weatherData?.tempLow || '',
        crew_count: '', subcontractors: '', work_completed: '', materials_delivered: '',
        delays_issues: '', safety_incident: 'None', safety_notes: '', general_notes: '' })
      setPhotos([])
    }
  }

  async function fetchWeather() {
    try {
      if (!navigator.geolocation) { setWeatherStatus('manual'); return }
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weathercode&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=auto&forecast_days=1`
        const res = await fetch(url)
        const data = await res.json()
        const code = data.current.weathercode
        const condition = WEATHER_MAP[code] || 'Partly cloudy'
        const tempHigh = Math.round(data.daily.temperature_2m_max[0])
        const tempLow = Math.round(data.daily.temperature_2m_min[0])
        const wd = { condition, tempHigh, tempLow, icon: WEATHER_ICON[condition] || '🌤️' }
        setWeatherData(wd)
        setForm(f => ({ ...f, weather: f.weather || condition, temp_high: f.temp_high || tempHigh, temp_low: f.temp_low || tempLow }))
        setWeatherStatus('loaded')
      }, () => setWeatherStatus('manual'))
    } catch { setWeatherStatus('manual') }
  }

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  function handlePhotoAdd(e) {
    Array.from(e.target.files).forEach(file => {
      const reader = new FileReader()
      reader.onload = ev => setPhotos(p => [...p, { file, preview: ev.target.result, caption: '', isNew: true }])
      reader.readAsDataURL(file)
    })
  }

  async function saveReport(complete = false) {
    if (!projectId) return
    complete ? setCompleting(true) : setSaving(true)
    const { data: { session } } = await supabase.auth.getSession()

    const photoUrls = []
    for (const ph of photos) {
      if (ph.isNew && ph.file) {
        const filename = `${session.user.id}/${Date.now()}-${ph.file.name}`
        const { data, error } = await supabase.storage.from('report-photos').upload(filename, ph.file)
        if (!error) {
          const { data: u } = supabase.storage.from('report-photos').getPublicUrl(filename)
          photoUrls.push({ url: u.publicUrl, caption: ph.caption })
        }
      } else if (ph.url) {
        photoUrls.push({ url: ph.url, caption: ph.caption })
      }
    }

    const payload = {
      project_id: projectId,
      superintendent_id: session.user.id,
      superintendent_name: profile?.full_name,
      date,
      ...form,
      temp_high: form.temp_high ? parseInt(form.temp_high) : null,
      temp_low: form.temp_low ? parseInt(form.temp_low) : null,
      crew_count: form.crew_count ? parseInt(form.crew_count) : null,
      photos: photoUrls.length > 0 ? JSON.stringify(photoUrls) : null,
      completed: complete,
      submitted_at: new Date().toISOString(),
    }

    if (existingReport) {
      await supabase.from('daily_reports').update(payload).eq('id', existingReport.id)
    } else {
      const { data } = await supabase.from('daily_reports').insert(payload).select().single()
      setExistingReport(data)
    }

    if (complete) { setLocked(true); setCompleting(false) }
    else { setSaved(true); setSaving(false); setTimeout(() => setSaved(false), 2000) }
  }

  const sections = [
    { id: 'weather', label: 'Weather', icon: '🌤' },
    { id: 'crew', label: 'Crew & Subcontractors', icon: '👷' },
    { id: 'work', label: 'Work Completed', icon: '🏗' },
    { id: 'delays', label: 'Delays & Issues', icon: '⚠️' },
    { id: 'safety', label: 'Safety', icon: '🦺' },
    { id: 'photos', label: 'Photos', icon: '📷' },
    { id: 'notes', label: 'General Notes', icon: '📝' },
  ]

  const inp = { width:'100%', border:'1px solid #e5e2dc', borderRadius:8, padding:'10px 12px', fontSize:14, background:'#fff', outline:'none', color:'#1a1a1a', fontFamily:'Georgia,serif' }
  const ta = { ...inp, resize:'vertical', lineHeight:1.5 }
  const lbl = { display:'block', fontSize:12, color:'#666', marginBottom:5, textTransform:'uppercase', letterSpacing:'0.06em' }

  return (
    <>
      <Head><title>Daily Log — R.L. Sohol</title></Head>
      <div style={{ minHeight:'100vh', background:'#f8f7f4', maxWidth:520, margin:'0 auto', paddingBottom:120 }}>

        {/* Header */}
        <div style={{ background:'#1a1a1a', color:'#fff', padding:'14px 16px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div>
            <div style={{ fontWeight:700, fontStyle:'italic', fontSize:18, letterSpacing:'-0.02em' }}>R.L. Sohol</div>
            <div style={{ fontSize:9, letterSpacing:'0.18em', textTransform:'uppercase', color:'#aaa' }}>General Contractor, Inc.</div>
          </div>
          <Link href="/dashboard" style={{ color:'#aaa', fontSize:13, textDecoration:'none' }}>← Home</Link>
        </div>

        {/* Title bar */}
        <div style={{ background:'#fff', borderBottom:'1px solid #e5e2dc', padding:'10px 16px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div style={{ fontWeight:700, fontSize:16 }}>Daily Log</div>
          {projects.length > 1 && (
            <select value={projectId} onChange={e => setProjectId(e.target.value)}
              style={{ border:'1px solid #e5e2dc', borderRadius:6, padding:'4px 8px', fontSize:12, background:'#f8f7f4', color:'#1a1a1a', outline:'none' }}>
              <option value="">Select project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
        </div>

        {/* Date navigation */}
        <div style={{ background:'#fff', borderBottom:'1px solid #e5e2dc', padding:'12px 16px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <button onClick={() => setDate(d => addDays(d, -1))} style={{ width:36, height:36, borderRadius:8, border:'1px solid #e5e2dc', background:'#f8f7f4', cursor:'pointer', fontSize:16, display:'flex', alignItems:'center', justifyContent:'center' }}>‹</button>
          <div style={{ textAlign:'center' }}>
            <div style={{ fontWeight:700, fontSize:15 }}>{fmtDate(date)}</div>
            {locked && <div style={{ fontSize:11, color:'#22c55e', fontWeight:600, marginTop:2 }}>✓ Day completed</div>}
            {!locked && existingReport && <div style={{ fontSize:11, color:'#f59e0b', marginTop:2 }}>Draft — not yet completed</div>}
            {!existingReport && <div style={{ fontSize:11, color:'#aaa', marginTop:2 }}>No report yet</div>}
          </div>
          <button onClick={() => setDate(d => addDays(d, 1))} disabled={date >= dateStr(new Date())}
            style={{ width:36, height:36, borderRadius:8, border:'1px solid #e5e2dc', background: date >= dateStr(new Date()) ? '#f0ede8' : '#f8f7f4', cursor: date >= dateStr(new Date()) ? 'default' : 'pointer', fontSize:16, display:'flex', alignItems:'center', justifyContent:'center', opacity: date >= dateStr(new Date()) ? 0.3 : 1 }}>›</button>
        </div>

        {locked && (
          <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:10, margin:'12px 16px', padding:'12px 14px', fontSize:13, color:'#166534', display:'flex', alignItems:'center', gap:8 }}>
            <span style={{ fontSize:18 }}>🔒</span>
            <div><strong>Day completed.</strong> This report is locked. Contact your PM to unlock.</div>
          </div>
        )}

        <div style={{ padding:'0 0 16px' }}>
          {sections.map(sec => (
            <div key={sec.id} style={{ borderBottom:'1px solid #e5e2dc', background:'#fff' }}>
              <button onClick={() => setOpenSection(openSection === sec.id ? null : sec.id)}
                style={{ width:'100%', background:'none', border:'none', padding:'16px', display:'flex', alignItems:'center', justifyContent:'space-between', cursor:'pointer', textAlign:'left' }}>
                <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <span style={{ fontSize:20 }}>{sec.icon}</span>
                  <span style={{ fontWeight:600, fontSize:15, color:'#1a1a1a' }}>{sec.label}</span>
                </div>
                <span style={{ color:'#aaa', fontSize:18, transform: openSection === sec.id ? 'rotate(90deg)' : 'none', transition:'0.2s' }}>›</span>
              </button>

              {openSection === sec.id && (
                <div style={{ padding:'0 16px 20px' }}>

                  {sec.id === 'weather' && (<>
                    {weatherStatus === 'loading' && <div style={{ fontSize:13, color:'#888', padding:'8px 0' }}>📍 Getting weather for your location...</div>}
                    {weatherStatus === 'loaded' && weatherData && (
                      <div style={{ background:'#f8f7f4', borderRadius:10, padding:'12px', marginBottom:12, display:'flex', alignItems:'center', gap:12 }}>
                        <span style={{ fontSize:32 }}>{weatherData.icon}</span>
                        <div>
                          <div style={{ fontWeight:600 }}>{weatherData.condition}</div>
                          <div style={{ fontSize:12, color:'#666' }}>High {weatherData.tempHigh}°F · Low {weatherData.tempLow}°F · Auto-filled</div>
                        </div>
                        <button onClick={() => setWeatherStatus('manual')} style={{ marginLeft:'auto', background:'none', border:'none', fontSize:12, color:'#888', cursor:'pointer' }}>Edit</button>
                      </div>
                    )}
                    {(weatherStatus === 'manual' || weatherStatus === 'error') && (<>
                      <div style={{ marginBottom:12 }}>
                        <label style={lbl}>Weather conditions</label>
                        <select style={inp} value={form.weather} onChange={e => set('weather', e.target.value)} disabled={locked}>
                          <option value="">Select</option>
                          {['Sunny','Partly cloudy','Overcast','Light rain','Heavy rain','Windy','Foggy','Snow'].map(w => <option key={w}>{w}</option>)}
                        </select>
                      </div>
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                        <div><label style={lbl}>High (°F)</label><input style={inp} type="number" value={form.temp_high} onChange={e => set('temp_high', e.target.value)} disabled={locked} /></div>
                        <div><label style={lbl}>Low (°F)</label><input style={inp} type="number" value={form.temp_low} onChange={e => set('temp_low', e.target.value)} disabled={locked} /></div>
                      </div>
                    </>)}
                    <div style={{ marginTop:12 }}>
                      <label style={lbl}>Site condition</label>
                      <select style={inp} value={form.site_condition} onChange={e => set('site_condition', e.target.value)} disabled={locked}>
                        <option value="">Select</option>
                        {['Excellent','Good','Fair','Poor','Unsafe — work stopped'].map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                  </>)}

                  {sec.id === 'crew' && (<>
                    <div style={{ marginBottom:12 }}><label style={lbl}>Total crew count</label><input style={inp} type="number" placeholder="e.g. 14" value={form.crew_count} onChange={e => set('crew_count', e.target.value)} disabled={locked} /></div>
                    <div><label style={lbl}>Subcontractors on site</label><textarea style={ta} rows={3} placeholder={"Electrical – 3\nPlumbing – 2"} value={form.subcontractors} onChange={e => set('subcontractors', e.target.value)} disabled={locked} /></div>
                  </>)}

                  {sec.id === 'work' && (<>
                    <div style={{ marginBottom:12 }}><label style={lbl}>Work completed today <span style={{ color:'#dc2626' }}>*</span></label><textarea style={ta} rows={5} placeholder="Describe work completed today..." value={form.work_completed} onChange={e => set('work_completed', e.target.value)} disabled={locked} /></div>
                    <div><label style={lbl}>Materials delivered</label><textarea style={ta} rows={3} placeholder="List materials received on site..." value={form.materials_delivered} onChange={e => set('materials_delivered', e.target.value)} disabled={locked} /></div>
                  </>)}

                  {sec.id === 'delays' && (
                    <div><label style={lbl}>Delays or issues</label><textarea style={ta} rows={4} placeholder="Describe any delays, blockers, or issues..." value={form.delays_issues} onChange={e => set('delays_issues', e.target.value)} disabled={locked} /></div>
                  )}

                  {sec.id === 'safety' && (<>
                    <div style={{ marginBottom:12 }}>
                      <label style={lbl}>Incidents / near misses</label>
                      <select style={inp} value={form.safety_incident} onChange={e => set('safety_incident', e.target.value)} disabled={locked}>
                        {['None','Near miss','First aid','Recordable','Lost time'].map(o => <option key={o}>{o}</option>)}
                      </select>
                    </div>
                    <div><label style={lbl}>Safety notes</label><textarea style={ta} rows={3} placeholder="Toolbox talk, observations, corrective actions..." value={form.safety_notes} onChange={e => set('safety_notes', e.target.value)} disabled={locked} /></div>
                  </>)}

                  {sec.id === 'photos' && (<>
                    <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, marginBottom:12 }}>
                      {photos.map((ph, idx) => (
                        <div key={idx} style={{ position:'relative' }}>
                          <img src={ph.preview || ph.url} style={{ aspectRatio:'1', borderRadius:8, objectFit:'cover', width:'100%' }} alt="" />
                          {!locked && <button onClick={() => setPhotos(p => p.filter((_,i) => i !== idx))}
                            style={{ position:'absolute', top:4, right:4, background:'rgba(0,0,0,0.6)', border:'none', color:'#fff', borderRadius:'50%', width:22, height:22, cursor:'pointer', fontSize:14, lineHeight:1 }}>×</button>}
                        </div>
                      ))}
                      {!locked && (
                        <label style={{ aspectRatio:'1', borderRadius:8, border:'2px dashed #ccc', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', cursor:'pointer', background:'#fafafa' }}>
                          <input type="file" accept="image/*" capture="environment" multiple onChange={handlePhotoAdd} style={{ display:'none' }} />
                          <span style={{ fontSize:24 }}>📷</span>
                          <span style={{ fontSize:10, color:'#aaa', marginTop:4 }}>Add photo</span>
                        </label>
                      )}
                    </div>
                    {photos.map((ph, idx) => (
                      <input key={idx} style={{ ...inp, fontSize:12, marginBottom:8 }} placeholder={`Caption for photo ${idx+1}`} value={ph.caption} onChange={e => { const p=[...photos]; p[idx]={...p[idx],caption:e.target.value}; setPhotos(p) }} disabled={locked} />
                    ))}
                  </>)}

                  {sec.id === 'notes' && (
                    <div><label style={lbl}>Additional notes</label><textarea style={ta} rows={3} placeholder="Any other notes for the record..." value={form.general_notes} onChange={e => set('general_notes', e.target.value)} disabled={locked} /></div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bottom action bar */}
        {!locked && (
          <div style={{ position:'fixed', bottom:0, left:'50%', transform:'translateX(-50%)', width:'100%', maxWidth:520, background:'#fff', borderTop:'1px solid #e5e2dc', padding:'12px 16px', display:'flex', gap:10 }}>
            <button onClick={() => saveReport(false)} disabled={saving || !projectId}
              style={{ flex:1, background:'#f8f7f4', border:'1px solid #e5e2dc', borderRadius:10, padding:'13px', fontSize:14, cursor:'pointer', fontWeight:500, color:'#1a1a1a' }}>
              {saving ? 'Saving...' : saved ? '✓ Saved' : 'Save Draft'}
            </button>
            <button onClick={() => saveReport(true)} disabled={completing || !projectId || !form.work_completed.trim()}
              style={{ flex:2, background:'#1a1a1a', border:'none', borderRadius:10, padding:'13px', fontSize:15, cursor:'pointer', fontWeight:700, color:'#fff', opacity: (!projectId || !form.work_completed.trim()) ? 0.5 : 1 }}>
              {completing ? 'Completing...' : 'Complete Day'}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
