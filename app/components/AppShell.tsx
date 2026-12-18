'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useLanguage, LanguageSwitch } from '@/lib/i18n'
import Icon, { type IconName } from './Icon'
import Avatar from './Avatar'
import { NotificationProvider, useNotifications, type NotifType } from './Notifications'

type Me = { id: string; nom: string; photo_url: string | null; is_admin: boolean }
type Item = { href: string; icon: IconName; fr: string; en: string; match: string[]; notif?: NotifType; mobile?: boolean }

const ITEMS: Item[] = [
  { href: '/annuaire', icon: 'home', fr: 'Accueil', en: 'Home', match: ['/annuaire'], mobile: true },
  { href: '/fresqueurs', icon: 'users', fr: 'Annuaire', en: 'Directory', match: ['/fresqueurs', '/profile'], mobile: true },
  { href: '/agenda', icon: 'calendar', fr: 'Agenda', en: 'Calendar', match: ['/agenda'], notif: 'agenda', mobile: true },
  { href: '/crm', icon: 'briefcase', fr: 'CRM', en: 'CRM', match: ['/crm'], notif: 'crm', mobile: true },
  { href: '/veille', icon: 'news', fr: 'Veille IA', en: 'AI Watch', match: ['/veille'], notif: 'veille' },
  { href: '/formation', icon: 'cap', fr: 'Se former', en: 'Training', match: ['/formation'], mobile: true },
]

export const EXTERNAL: { href: string; icon: IconName; fr: string; en: string }[] = [
  { href: 'https://community.lafresquedelia.com/la-fresque-de-lia/channels/town-square', icon: 'chat', fr: 'Mattermost', en: 'Mattermost' },
  { href: 'https://drive.google.com/drive/u/0/folders/15CjtB5Mw-vdrBguv4VdQtWgMU7A6lEq4', icon: 'folder', fr: 'Drive', en: 'Drive' },
  { href: 'https://fresquedelia.ovh/', icon: 'cards', fr: 'Cartes de la fresque', en: 'Fresco cards' },
]

const PUBLIC = ['/', '/login', '/register', '/forgot-password', '/reset-password', '/offline']
const isBare = (path: string) =>
  PUBLIC.includes(path) || path.startsWith('/legal') || /^\/formation\/modules\/.+/.test(path) // les quiz restent en plein écran

function Count({ n }: { n: number }) {
  const { lang } = useLanguage()
  if (!n) return null
  return <span className="nav-count" aria-label={lang === 'en' ? `${n} new` : `${n} nouveau${n > 1 ? 'x' : ''}`}>{n > 9 ? '9+' : n}</span>
}

function Menu({ me, children }: { me: Me | null; children: React.ReactNode }) {
  const pathname = usePathname() || ''
  const { lang } = useLanguage()
  const { counts } = useNotifications()
  const label = (i: { fr: string; en: string }) => lang === 'en' ? i.en : i.fr
  const active = (i: Item) => i.match.some(m => pathname === m || pathname.startsWith(m + '/'))
  const logout = async () => { await createClient().auth.signOut(); window.location.href = '/' }

  return (
    <div className="app-shell">
      <aside className="app-side">
        <Link href="/annuaire" className="app-logo"><img src="/logo-fresque.png" alt="La Fresque de l’IA by Galances" width={136} height={75} /></Link>
        <nav className="side-nav" aria-label={lang === 'en' ? 'Main menu' : 'Menu principal'}>
          {ITEMS.map(i => (
            <Link key={i.href} href={i.href} className={active(i) ? 'side-link active' : 'side-link'} aria-current={active(i) ? 'page' : undefined}>
              <Icon name={i.icon} />{label(i)}{i.notif && <Count n={counts[i.notif]} />}
            </Link>
          ))}
        </nav>
        <nav className="side-nav side-extra" aria-label={lang === 'en' ? 'Resources' : 'Ressources'}>
          {EXTERNAL.map(e => <a key={e.href} href={e.href} target="_blank" rel="noopener noreferrer" className="side-link"><Icon name={e.icon} size={18} />{label(e)}</a>)}
        </nav>
        <div className="side-foot">
          <div className="side-me">
            <Avatar id={me?.id} nom={me?.nom} photo={me?.photo_url} size={40} />
            <div><strong>{me?.nom || '…'}</strong><Link href="/dashboard">{lang === 'en' ? 'My profile' : 'Mon profil'}</Link></div>
          </div>
          <div className="side-tools">
            <LanguageSwitch />
            {me?.is_admin && <Link href="/admin" className="btn btn-sm">Admin</Link>}
            <button type="button" className="icon-btn" onClick={logout} aria-label={lang === 'en' ? 'Log out' : 'Se déconnecter'} title={lang === 'en' ? 'Log out' : 'Se déconnecter'}><Icon name="logout" size={18} /></button>
          </div>
        </div>
      </aside>

      <header className="app-top">
        <Link href="/annuaire"><img src="/logo-fresque.png" alt="La Fresque de l’IA by Galances" width={95} height={52} /></Link>
        <LanguageSwitch />
        <Link href="/dashboard" aria-label={lang === 'en' ? 'My profile' : 'Mon profil'}><Avatar id={me?.id} nom={me?.nom} photo={me?.photo_url} size={42} /></Link>
      </header>

      <div className="app-main">{children}</div>

      <nav className="app-tabs" aria-label={lang === 'en' ? 'Main menu' : 'Menu principal'}>
        {ITEMS.filter(i => i.mobile).map(i => (
          <Link key={i.href} href={i.href} className={active(i) ? 'active' : undefined} aria-current={active(i) ? 'page' : undefined}>
            <span className="tab-icon"><Icon name={i.icon} size={21} />{i.notif && <Count n={counts[i.notif]} />}</span>{label(i)}
          </Link>
        ))}
      </nav>
    </div>
  )
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/'
  const bare = isBare(pathname)
  const isPublic = PUBLIC.includes(pathname) || pathname.startsWith('/legal')
  const [me, setMe] = useState<Me | null>(null)

  useEffect(() => {
    if (isPublic || me) return
    let alive = true
    const sb = createClient()
    sb.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await sb.from('animateurs').select('id, nom, photo_url, is_admin').eq('id', user.id).maybeSingle()
      if (alive) setMe(data || { id: user.id, nom: user.email || '', photo_url: null, is_admin: false })
    }).catch(() => {})
    return () => { alive = false }
  }, [isPublic, me])

  if (bare) return <>{children}</>
  return <NotificationProvider userId={me?.id || null}><Menu me={me}>{children}</Menu></NotificationProvider>
}
