'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import Icon, { type IconName } from '@/app/components/Icon'
import Avatar from '@/app/components/Avatar'
import { useNotifications } from '@/app/components/Notifications'
import { EXTERNAL } from '@/app/components/AppShell'

type Candidature = { statut: string | null; nom_manuel?: string | null }
type Event = {
  id: string; type_evenement: string; lieu: string; date: string; heure: string | null; animateur_id: string
  animateur: { nom: string } | null; candidatures: Candidature[] | null
}
type Member = { id: string; nom: string; ville: string | null; photo_url: string | null }
type Module = { id: string; titre: string; titre_en: string | null; slug: string | null }

const TYPES: Record<string, [string, string]> = {
  fresque: ["Fresque de l'IA", 'AI Fresco'], cafe_ia: ['Café IA', 'AI Café'], rencontre: ['Rencontre', 'Meetup'],
  soiree: ['Soirée', 'Social evening'], seminaire: ['Séminaire', 'Seminar'], autre: ['Événement', 'Event'],
}

function HeroCard({ top, icon, tone, title, text, href, action, ink }: {
  top: string; icon: IconName; tone: string; title: string; text: string; href: string; action: string; ink?: boolean
}) {
  return (
    <article className="hero-card">
      <div className="hero-top" style={{ background: tone, color: ink ? '#FFFFFF' : tone === '#FFD3A6' ? '#8A4200' : '#4A4E54' }}><span>{top}</span><Icon name={icon} size={26} /></div>
      <div className="hero-body">
        <h2>{title}</h2><p>{text}</p>
        <Link href={href} className={ink ? 'btn btn-primary' : 'btn'}>{action}</Link>
      </div>
    </article>
  )
}

export default function EspacePage() {
  const { lang } = useLanguage()
  const tr = (fr: string, en: string) => lang === 'en' ? en : fr
  const { counts, permission, enable } = useNotifications()
  const [me, setMe] = useState<{ id: string; nom: string; is_admin?: boolean } | null>(null)
  const [events, setEvents] = useState<Event[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [modules, setModules] = useState<Module[]>([])
  const [done, setDone] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/'; return }
      const now = new Date()
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const [mine, ev, people, mods, progs] = await Promise.all([
        supabase.from('animateurs').select('id, nom, is_admin').eq('id', user.id).maybeSingle(),
        supabase.from('interventions').select('*, animateur:animateurs(nom), candidatures(*)').gte('date', today).order('date').limit(50),
        supabase.from('animateurs').select('id, nom, ville, photo_url').neq('id', user.id).order('created_at', { ascending: false }).limit(4),
        supabase.from('modules').select('id, titre, titre_en, slug').eq('actif', true).order('ordre'),
        supabase.from('progressions').select('module_id').eq('animateur_id', user.id).eq('completed', true),
      ])
      setMe(mine.data || { id: user.id, nom: '' })
      setEvents((ev.data || []) as Event[])
      setMembers(people.data || [])
      setModules(mods.data || [])
      setDone(new Set((progs.data || []).map(p => p.module_id)))
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="page"><p>{tr('Chargement…', 'Loading…')}</p></div>

  const locale = lang === 'en' ? 'en-GB' : 'fr-FR'
  const day = (d: string) => new Date(d + 'T12:00:00')
  const short = (d: string) => day(d).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  const typeOf = (e: Event) => (TYPES[e.type_evenement] || TYPES.autre)[lang === 'en' ? 1 : 0]
  const hour = (e: Event) => e.heure ? e.heure.slice(0, 5) : ''

  const pendingOf = (e: Event) => (e.candidatures || []).filter(c => c.statut === 'en_attente').length
  const own = events.filter(e => e.animateur_id === me?.id)
  const mineNext = own.find(e => pendingOf(e) > 0) || own[0]
  const pending = mineNext ? pendingOf(mineNext) : 0
  const next = mineNext || events[0]

  const doneCount = modules.filter(m => done.has(m.id)).length
  const todo = modules.find(m => !done.has(m.id))
  const firstName = (me?.nom || '').trim().split(/\s+/)[0]

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{tr('Bonjour', 'Hello')} {firstName}</h1>
          <p>{tr('Voici ce qui vous attend.', 'Here is what is coming up.')}</p>
        </div>
        <Link href="/agenda?nouveau=1" className="btn"><Icon name="plus" size={18} />{tr('Nouvel événement', 'New event')}</Link>
      </header>

      {permission === 'default' && (
        <div className="notice">
          <Icon name="bell" size={24} />
          <div><strong>{tr('Recevoir les alertes', 'Get alerts')}</strong><div className="row-sub">{tr('Nouveaux événements, clients et documents, tant que l’application est ouverte.', 'New events, clients and documents, while the app is open.')}</div></div>
          <button type="button" className="btn btn-primary" onClick={enable}>{tr('Activer', 'Turn on')}</button>
        </div>
      )}
      {permission === 'denied' && (
        <p className="page-note">{tr('Les alertes sont bloquées dans votre navigateur. Vous pouvez les réautoriser dans les réglages de ce site.', 'Alerts are blocked in your browser. You can allow them again in this site’s settings.')}</p>
      )}

      <section className="hero" aria-label={tr('À suivre', 'Up next')}>
        <svg aria-hidden="true" viewBox="0 0 1100 400" preserveAspectRatio="none">
          <path d="M-20 90C70 40 250 330 362 300S500 60 600 60 660 330 738 300 900 40 1120 130" fill="none" stroke="#FF8002" strokeWidth="10" strokeLinecap="round" />
        </svg>
        <div className="hero-cards">
          <HeroCard top={next ? short(next.date) : tr('Agenda', 'Calendar')} icon="calendar" tone="#CC4C00" ink
            title={next ? `${typeOf(next)}, ${next.lieu}` : tr('Aucun événement prévu', 'Nothing planned yet')}
            text={!next ? tr('Proposez une date à la communauté.', 'Suggest a date to the community.')
              : pending > 0 ? tr(`${pending} candidature${pending > 1 ? 's attendent' : ' attend'} votre réponse.`, `${pending} application${pending > 1 ? 's are' : ' is'} waiting for your answer.`)
              : mineNext ? tr('Votre prochain rendez-vous.', 'Your next event.')
              : tr(`Organisé par ${next.animateur?.nom || 'la communauté'}.`, `Hosted by ${next.animateur?.nom || 'the community'}.`)}
            href={next ? `/agenda?evenement=${next.id}` : '/agenda'} action={pending > 0 ? tr('Répondre', 'Answer') : tr('Voir', 'View')} />
          <HeroCard top={modules.length ? tr(`${doneCount} sur ${modules.length}`, `${doneCount} of ${modules.length}`) : tr('Formation', 'Training')} icon="cap" tone="#FFD3A6"
            title={todo ? (lang === 'en' && todo.titre_en ? todo.titre_en : todo.titre) : modules.length ? tr('Parcours terminé', 'Training complete') : tr('Se former', 'Training')}
            text={todo ? tr('Le prochain module de votre parcours.', 'The next module on your path.') : tr('Retrouvez vos modules et vos badges.', 'Find your modules and badges.')}
            href={todo ? `/formation/modules/${todo.slug || todo.id}` : '/formation'} action={todo ? (doneCount ? tr('Continuer', 'Continue') : tr('Commencer', 'Start')) : tr('Voir', 'View')} />
          <HeroCard top={counts.veille ? tr(`${counts.veille} doc${counts.veille > 1 ? 's' : ''}`, `${counts.veille} doc${counts.veille > 1 ? 's' : ''}`) : tr('Veille', 'Watch')} icon="news" tone="#DDE0E3"
            title={counts.veille ? tr('Du nouveau en veille', 'New in AI Watch') : tr('Veille IA', 'AI Watch')}
            text={counts.veille ? tr('Ajoutés depuis votre dernière visite.', 'Added since your last visit.') : tr('Droit, cas d’usage et RSE.', 'Law, use cases and CSR.')}
            href="/veille" action={tr('Lire', 'Read')} />
        </div>
      </section>

      <div className="home-grid">
        <section className="panel">
          <div className="panel-head"><h2>{tr('Prochains rendez-vous', 'Upcoming events')}</h2><Link href="/agenda" className="link">{tr('Tout l’agenda', 'Full calendar')}</Link></div>
          {events.length === 0 ? <p className="row-sub">{tr('Aucun événement à venir.', 'No upcoming events.')}</p> : (
            <ul className="rows">
              {events.slice(0, 4).map(e => (
                <li key={e.id}><Link href={`/agenda?evenement=${e.id}`} className="row">
                  <span className="row-date"><b>{day(e.date).getDate()}</b>{day(e.date).toLocaleDateString(locale, { month: 'short' })}</span>
                  <span className="row-main"><span className="row-title">{typeOf(e)}, {e.lieu}</span><br />
                    <span className="row-sub">{hour(e)}{e.animateur && e.animateur_id !== me?.id ? ` · ${e.animateur.nom}` : ''}</span></span>
                  {e.animateur_id === me?.id && <span className="chip chip-hot">{tr('Vous organisez', 'You host')}</span>}
                </Link></li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-head"><h2>{tr('Derniers arrivés', 'New members')}</h2><Link href="/fresqueurs" className="link">{tr('Annuaire', 'Directory')}</Link></div>
          <ul className="rows">
            {members.map(m => (
              <li key={m.id}><Link href={`/profile/${m.id}`} className="row">
                <Avatar id={m.id} nom={m.nom} photo={m.photo_url} size={46} />
                <span className="row-main"><span className="row-title">{m.nom}</span>{m.ville && <><br /><span className="row-sub">{m.ville}</span></>}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel only-mobile">
        <h2>{tr('Ressources', 'Resources')}</h2>
        <ul className="rows" style={{ marginTop: 10 }}>
          <li><Link href="/veille" className="row"><span className="tile"><Icon name="news" /></span><span className="row-main row-title">{tr('Veille IA', 'AI Watch')}</span><Icon name="right" size={18} /></Link></li>
          {EXTERNAL.map(e => <li key={e.href}><a href={e.href} target="_blank" rel="noopener noreferrer" className="row"><span className="tile"><Icon name={e.icon} /></span><span className="row-main row-title">{lang === 'en' ? e.en : e.fr}</span><Icon name="right" size={18} /></a></li>)}
          {me?.is_admin && <li><Link href="/admin" className="row"><span className="tile"><Icon name="shield" /></span><span className="row-main row-title">Administration</span><Icon name="right" size={18} /></Link></li>}
          <li><button type="button" className="row" style={{ width: '100%', border: 0, background: 'none', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}
            onClick={async () => { await createClient().auth.signOut(); window.location.href = '/' }}><span className="tile"><Icon name="logout" /></span><span className="row-main row-title">{tr('Se déconnecter', 'Log out')}</span></button></li>
        </ul>
      </section>
    </div>
  )
}
