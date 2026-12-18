'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useLanguage, LanguageSwitch } from '@/lib/i18n'
import Icon, { type IconName } from '@/app/components/Icon'

const CARDS: { fr: string; en: string; icon: IconName; x: number; y: number; r: number; ink?: boolean }[] = [
  { fr: 'Comprendre', en: 'Understand', icon: 'search', x: 9, y: 10, r: -5 },
  { fr: 'Débattre', en: 'Debate', icon: 'chat', x: 39, y: 33, r: 3, ink: true },
  { fr: 'Relier', en: 'Connect', icon: 'cards', x: 69, y: 13, r: 5 },
  { fr: 'Décider', en: 'Decide', icon: 'check', x: 62, y: 61, r: -4 },
  { fr: 'Animer', en: 'Facilitate', icon: 'users', x: 14, y: 63, r: 4, ink: true },
]

export default function HomePage() {
  const { t, lang } = useLanguage()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) window.location.href = '/annuaire'
      else setChecking(false)
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(t('auth.loginError')); setLoading(false) }
    else window.location.href = '/annuaire'
  }

  if (checking) return null

  return (
    <div className="login">
      <div className="login-art" aria-hidden="true">
        <svg viewBox="0 0 800 900" preserveAspectRatio="none">
          <path d="M-20 160C220 60 260 420 420 420S560 120 760 250 620 760 380 640 60 620 -20 800" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
        </svg>
        {CARDS.map(c => (
          <div key={c.fr} className={c.ink ? 'login-card ink' : 'login-card'} style={{ left: `${c.x}%`, top: `${c.y}%`, transform: `rotate(${c.r}deg)` }}>
            <Icon name={c.icon} size={34} /><span>{lang === 'en' ? c.en : c.fr}</span>
          </div>
        ))}
      </div>
      <main className="login-main">
        <form className="login-box" onSubmit={handleSubmit}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <img src="/logo-fresque.png" alt="La Fresque de l’IA by Galances" width={172} height={95} />
            <LanguageSwitch />
          </div>
          <div>
            <h1>{lang === 'en' ? 'The facilitators’ space' : 'L’espace des animateurs'}</h1>
            <p style={{ marginTop: 10, fontSize: 17, color: 'var(--text2)' }}>{lang === 'en' ? 'Log in to join the network.' : 'Connectez-vous pour retrouver le réseau.'}</p>
          </div>
          {error && <div className="alert alert-error" role="alert" style={{ margin: 0 }}>{error}</div>}
          <div>
            <label className="form-label" htmlFor="email">{t('auth.email')}</label>
            <input id="email" className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <div>
            <label className="form-label" htmlFor="password">{t('auth.password')}</label>
            <input id="password" className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? '…' : t('auth.submitLogin')}</button>
          <p style={{ color: 'var(--text2)' }}>{lang === 'en' ? 'Trouble logging in?' : 'Un problème pour entrer ?'}{' '}
            <a className="link" href="mailto:n.blanchon@galancesconseil.fr?subject=Probl%C3%A8me%20de%20connexion%20%E2%80%94%20Espace%20Fresque%20de%20l%27IA&body=Bonjour%2C%0A%0AJe%20n%27arrive%20pas%20%C3%A0%20me%20connecter%20%C3%A0%20mon%20espace%20animateur.%0A%0AMon%20email%20%3A%20%0A%0AMerci%20de%20votre%20aide.">{lang === 'en' ? 'Contact the admin' : 'Contacter l’admin'}</a>
          </p>
        </form>
      </main>
    </div>
  )
}
