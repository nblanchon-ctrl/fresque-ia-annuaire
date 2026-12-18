'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { deleteUser } from '@/lib/deleteUser'
import type { Animateur } from '@/lib/types'
import { BadgesDisplay } from '@/components/Badges'
import { useLanguage, LanguageSwitch } from '@/lib/i18n'

const COLORS = [
  { bg: '#EEEDFE', text: '#3C3489' }, { bg: '#E1F5EE', text: '#085041' },
  { bg: '#FAECE7', text: '#993C1D' }, { bg: '#E6F1FB', text: '#0C447C' },
  { bg: '#FAEEDA', text: '#633806' }, { bg: '#FBEAF0', text: '#72243E' },
  { bg: '#EAF3DE', text: '#27500A' }, { bg: '#F1EFE8', text: '#444441' },
]

function initials(nom: string) {
  return nom.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?'
}
function colorFor(id: string) {
  const n = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  return COLORS[n % COLORS.length]
}


function CritiqueIABadge({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="100" cy="100" r="96" fill="#FEF9EC" stroke="#C9A84C" strokeWidth="4"/>
      <ellipse cx="108" cy="68" rx="24" ry="26" fill="#1a1a2e"/>
      <rect x="97" y="90" width="14" height="12" rx="3" fill="#1a1a2e"/>
      <path d="M62 104 Q78 98 97 104 L111 104 Q130 106 140 115 L140 144 L62 144 Z" fill="#1a1a2e"/>
      <path d="M74 112 Q65 116 61 124 Q58 132 65 138 Q70 142 77 138" stroke="#1a1a2e" strokeWidth="8" strokeLinecap="round" fill="none"/>
      <ellipse cx="80" cy="84" rx="8" ry="6" fill="#1a1a2e"/>
      <circle cx="148" cy="70" r="6" fill="#C9A84C" opacity="0.9"/>
      <text x="148" y="74" textAnchor="middle" fontSize="7" fill="white" fontWeight="900">I</text>
      <ellipse cx="154" cy="91" rx="7" ry="4" fill="none" stroke="#C9A84C" strokeWidth="1.8"/>
      <circle cx="154" cy="91" r="2" fill="#C9A84C"/>
      <path d="M147 107 L160 107" stroke="#C9A84C" strokeWidth="2" strokeLinecap="round"/>
      <path d="M157 103 L162 107 L157 111" stroke="#C9A84C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    </svg>
  )
}
function PCBBadge({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" rx="100" fill="#DFFBEE"/>
      <path d="M20 100 L58 100 L58 58 L100 58" stroke="#00A85E" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M180 100 L142 100 L142 58 L100 58" stroke="#00A85E" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M100 180 L100 142 L142 142 L142 100" stroke="#00A85E" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M100 20 L100 58 L58 58 L58 100" stroke="#00A85E" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="60" y="60" width="80" height="80" rx="8" fill="#C6F0DA" stroke="#00A85E" strokeWidth="5"/>
      <rect x="74" y="74" width="52" height="52" rx="4" fill="#E8FBF2"/>
      {([[85,85],[100,85],[115,85],[85,100],[115,100],[85,115],[100,115],[115,115]] as [number,number][]).map(([cx,cy],i)=>(<circle key={i} cx={cx} cy={cy} r="5" fill="#00A85E"/>))}
      <rect x="90" y="90" width="20" height="20" rx="3" fill="#007A44" stroke="#00A85E" strokeWidth="3"/>
      <text x="100" y="103" textAnchor="middle" fontSize="9" fill="white" fontWeight="900" fontFamily="monospace">AI</text>
    </svg>
  )
}

function JusticeBadge({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" rx="100" fill="#FEF3D0"/>
      <rect x="97" y="55" width="6" height="100" fill="#C9A84C"/>
      <rect x="68" y="152" width="64" height="8" rx="4" fill="#C9A84C"/>
      <rect x="38" y="58" width="124" height="6" rx="3" fill="#C9A84C"/>
      <line x1="55" y1="64" x2="55" y2="92" stroke="#C9A84C" strokeWidth="3"/>
      <ellipse cx="55" cy="97" rx="23" ry="6" fill="none" stroke="#C9A84C" strokeWidth="3"/>
      <path d="M32 95 Q55 110 78 95" fill="none" stroke="#C9A84C" strokeWidth="3"/>
      <line x1="145" y1="64" x2="145" y2="84" stroke="#C9A84C" strokeWidth="3"/>
      <ellipse cx="145" cy="89" rx="23" ry="6" fill="none" stroke="#C9A84C" strokeWidth="3"/>
      <path d="M122 87 Q145 102 168 87" fill="none" stroke="#C9A84C" strokeWidth="3"/>
    </svg>
  )
}


export default function FresqueursPage() {
  const { t } = useLanguage()
  const [animateurs, setAnimateurs] = useState<Animateur[]>([])
  const [me, setMe] = useState<Animateur | null>(null)
  const [search, setSearch] = useState('')
  const [region, setRegion] = useState('')
  const [competence, setCompetence] = useState('')
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newNom, setNewNom] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newRegion, setNewRegion] = useState('')
  const [newVille, setNewVille] = useState('')
  const [newTitre, setNewTitre] = useState('')
  const [newCompetences, setNewCompetences] = useState('')
  const [newBio, setNewBio] = useState('')
  const [saving, setSaving] = useState(false)
  const [pcbSet, setPcbSet] = useState<Set<string>>(new Set())
  const [droitSet, setDroitSet] = useState<Set<string>>(new Set())
  const [critiqueSet, setCritiqueSet] = useState<Set<string>>(new Set())
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/'; return }
      const [{ data: meData }, { data: list }] = await Promise.all([
        supabase.from('animateurs').select('*').eq('id', user.id).single(),
        supabase.from('animateurs').select('*').order('nom')
      ])
      setMe(meData)
      setAnimateurs(list || [])
      // Charger les progressions avec info module pour distinguer les badges
      const { data: progs } = await supabase
        .from('progressions')
        .select('animateur_id, modules(slug, titre)')
        .eq('completed', true)
      const newPcb = new Set<string>()
      const newDroit = new Set<string>()
      const critiqueMap = new Map<string, Set<string>>()
      ;(progs || []).forEach((p: { animateur_id: string, modules: { slug?: string, titre?: string }[] | null }) => {
        const mod = Array.isArray(p.modules) ? p.modules[0] : p.modules
        const slug = mod?.slug
        if (slug === 'droit') {
          newDroit.add(p.animateur_id)
        } else if (slug === 'intelligence' || slug === 'conscience' || slug === 'decision') {
          if (!critiqueMap.has(p.animateur_id)) critiqueMap.set(p.animateur_id, new Set())
          critiqueMap.get(p.animateur_id)!.add(slug)
        } else {
          // No slug = module 4 ages de l'IA
          newPcb.add(p.animateur_id)
        }
      })
      const newCritique = new Set<string>()
      critiqueMap.forEach((slugs, aid) => {
        if (slugs.has('intelligence') && slugs.has('conscience') && slugs.has('decision')) {
          newCritique.add(aid)
        }
      })
      setPcbSet(newPcb)
      setDroitSet(newDroit)
      setCritiqueSet(newCritique)
      setLoading(false)
    }
    load()
  }, [])

  const handleDelete = async (id: string, nom: string) => {
    if (!confirm(t('directory.confirmDelete', { name: nom }))) return
    const failure = await deleteUser(id)
    if (failure) { alert(failure); return }
    setAnimateurs(prev => prev.filter(a => a.id !== id))
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const { data, error } = await supabase.from('animateurs').insert({
      id: crypto.randomUUID(),
      nom: newNom, email: newEmail, titre: newTitre,
      region: newRegion, ville: newVille, bio: newBio,
      competences: newCompetences.split(',').map(s => s.trim()).filter(Boolean),
    }).select().single()
    if (!error && data) {
      setAnimateurs(prev => [...prev, data].sort((a, b) => a.nom.localeCompare(b.nom)))
      setShowAddForm(false)
      setNewNom(''); setNewEmail(''); setNewTitre(''); setNewRegion(''); setNewVille(''); setNewCompetences(''); setNewBio('')
    }
    setSaving(false)
  }

  const regions = animateurs.map(a => a.region).filter((r): r is string => !!r).filter((v, i, a) => a.indexOf(v) === i).sort()
  const competences = animateurs.flatMap(a => a.competences).filter((v, i, a) => a.indexOf(v) === i).sort()

  const filtered = animateurs.filter(a => {
    const q = search.toLowerCase()
    const matchQ = !q || a.nom.toLowerCase().includes(q) ||
      (a.ville || '').toLowerCase().includes(q) ||
      (a.region || '').toLowerCase().includes(q) ||
      a.competences.some(c => c.toLowerCase().includes(q))
    return matchQ && (!region || a.region === region) && (!competence || a.competences.includes(competence))
  })

  if (loading) return <div className="container"><div className="empty"><p>{t('common.loading')}</p></div></div>

  return (
    <div className="container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ marginBottom: 6 }}>
            <a href="/annuaire" style={{ fontSize: 13, color: 'var(--text2)' }}>← {t('espace.title')}</a>
          </div>
          <h1 className="page-title" style={{ marginBottom: 2 }}>{t('espace.directory')}</h1>
          <p style={{ fontSize: 13, color: 'var(--text2)' }}>
            {t('directory.connectedAs')} <strong>{me?.nom}</strong>
            {me?.is_admin && <span className="badge badge-admin" style={{ marginLeft: 8 }}>{t('profile.admin')}</span>}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <LanguageSwitch />
          <Link href="/dashboard" className="btn btn-sm">{t('nav.myProfile')}</Link>
          {me?.is_admin && (
            <button className="btn btn-sm btn-primary" onClick={() => setShowAddForm(v => !v)}>
              {showAddForm ? t('common.cancel') : `+ ${t('directory.addAnimator')}`}
            </button>
          )}
        </div>
      </div>

      {me?.is_admin && showAddForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: 15, fontWeight: 500, marginBottom: '1rem' }}>{t('directory.newAnimator')}</div>
          <form onSubmit={handleAdd}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t('directory.name')}</label>
                <input className="form-input" value={newNom} onChange={e => setNewNom(e.target.value)} required placeholder="Marie Dupont" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t('directory.title2')}</label>
                <input className="form-input" value={newTitre} onChange={e => setNewTitre(e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t('directory.email')}</label>
                <input className="form-input" type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t('directory.phone')}</label>
                <input className="form-input" placeholder="+33 6 …" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t('directory.region')}</label>
                <input className="form-input" value={newRegion} onChange={e => setNewRegion(e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t('directory.city')}</label>
                <input className="form-input" value={newVille} onChange={e => setNewVille(e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
                <label className="form-label">{t('directory.skillsLabel')}</label>
                <input className="form-input" value={newCompetences} onChange={e => setNewCompetences(e.target.value)} placeholder="Facilitation, Entreprises, RSE" />
              </div>
              <div className="form-group" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
                <label className="form-label">{t('directory.bio')}</label>
                <textarea className="form-input" value={newBio} onChange={e => setNewBio(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={() => setShowAddForm(false)}>{t('common.cancel')}</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? '…' : t('common.add')}</button>
            </div>
          </form>
        </div>
      )}

      <div className="filters">
        <input type="text" placeholder={t('directory.searchPlaceholder')}
          value={search} onChange={e => setSearch(e.target.value)} />
        <select value={region} onChange={e => setRegion(e.target.value)}>
          <option value="">{t('directory.allRegions')}</option>
          {regions.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={competence} onChange={e => setCompetence(e.target.value)}>
          <option value="">{t('directory.allSkills')}</option>
          {competences.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="stats-bar">
        <span className="stat-pill"><strong>{filtered.length}</strong> {filtered.length > 1 ? t('directory.animatorCountPlural') : t('directory.animatorCount')}</span>
        <span className="stat-pill"><strong>{filtered.map(a => a.region).filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).length}</strong> {t('directory.regions')}</span>
        <span className="stat-pill"><strong>{filtered.flatMap(a => a.competences).filter((v, i, arr) => arr.indexOf(v) === i).length}</strong> {t('directory.skills')}</span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty"><p>{t('directory.noResults')}</p></div>
      ) : (
        <div className="animateurs-grid">
          {filtered.map(a => {
            const c = colorFor(a.id)
            return (
              <div key={a.id} style={{ position: 'relative' }}>
                <Link href={`/profile/${a.id}`} className="animateur-card">
                  <div style={{ position: 'relative', display: 'inline-block', marginBottom: 10 }}>
                    <div className="avatar" style={{ background: c.bg, color: c.text, marginBottom: 0 }}>
                      {a.photo_url ? <img src={a.photo_url} alt={a.nom} /> : initials(a.nom)}
                    </div>
                    {(() => {
                      const badges = []
                      if (pcbSet.has(a.id)) badges.push({ Badge: PCBBadge, color: '#00A85E', title: "Maîtrise IA — 4 âges" })
                      if (droitSet.has(a.id)) badges.push({ Badge: JusticeBadge, color: '#C9A84C', title: "Maîtrise Droit & IA" })
                      if (critiqueSet.has(a.id)) badges.push({ Badge: CritiqueIABadge, color: '#C9A84C', title: "Esprit Critique IA" })
                      const positions = badges.length === 1 ? [{ bottom: -2, right: -4 }] : badges.length === 2 ? [{ bottom: -2, right: -4 }, { bottom: -2, left: -4 }] : [{ bottom: -2, right: -4 }, { bottom: -14, right: 6 }, { bottom: -2, left: -4 }]
                      return badges.map(({ Badge, color, title }, i) => (
                        <div key={i} style={{ position: 'absolute', ...positions[i], width: 20, height: 20, borderRadius: '50%', boxShadow: '0 1px 4px rgba(0,0,0,0.2)', border: '1.5px solid ' + color, background: 'white' }} title={title}>
                          <Badge size={20}/>
                        </div>
                      ))
                    })()}
                  </div>
                  <div className="name">{a.nom}</div>
                  {a.titre && <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 2 }}>{a.titre}</div>}
                  <div className="location">{[a.ville, a.region].filter(Boolean).join(' · ')}</div>
                  {(a.badge_observateur || a.badge_coanimateur) && (
                    <div style={{ margin: '6px 0' }}>
                      <BadgesDisplay badge_observateur={a.badge_observateur} badge_coanimateur={a.badge_coanimateur} size="sm" />
                    </div>
                  )}
                  <div className="tags">
                    {a.competences.slice(0, 3).map(c => <span key={c} className="tag">{c}</span>)}
                    {a.competences.length > 3 && <span className="tag">+{a.competences.length - 3}</span>}
                  </div>
                </Link>
                {me?.is_admin && (
                  <button onClick={() => handleDelete(a.id, a.nom)}
                    style={{ position: 'absolute', top: 8, right: 8, background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: 'var(--text3)', lineHeight: 1, padding: '2px 4px', borderRadius: 4 }}
                    title={t('common.delete')}>×</button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
