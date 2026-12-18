'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import Icon from '@/app/components/Icon'

type Module = { id: string; titre: string; titre_en: string | null; description: string | null; description_en: string | null; slug: string | null }
const CRITIQUE = ['intelligence', 'conscience', 'decision']

export default function FormationPage() {
  const { lang } = useLanguage()
  const tr = (fr: string, en: string) => lang === 'en' ? en : fr
  const [modules, setModules] = useState<Module[]>([])
  const [done, setDone] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/'; return }
      const [{ data: mods }, { data: progs }] = await Promise.all([
        supabase.from('modules').select('*').eq('actif', true).order('ordre'),
        supabase.from('progressions').select('module_id').eq('animateur_id', user.id).eq('completed', true),
      ])
      setModules(mods || [])
      setDone(new Set((progs || []).map(p => p.module_id)))
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="page"><p>{tr('Chargement…', 'Loading…')}</p></div>

  const completed = modules.filter(m => done.has(m.id))
  const current = modules.find(m => !done.has(m.id))
  const critiqueLeft = CRITIQUE.filter(s => !completed.some(m => m.slug === s)).length
  const badges = [
    { name: tr('Maîtrise IA, les 4 âges', 'AI mastery, the 4 ages'), won: completed.some(m => !m.slug), left: 1 },
    { name: tr('Droit et IA', 'AI and law'), won: completed.some(m => m.slug === 'droit'), left: 1 },
    { name: tr('Esprit critique IA', 'Critical AI thinking'), won: critiqueLeft === 0, left: critiqueLeft },
  ]

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{tr('Se former', 'Training')}</h1>
          <p>{tr('Des modules courts, des quiz et des badges pour votre profil.', 'Short modules, quizzes and badges for your profile.')}</p>
        </div>
        <Link href="/formation/progression" className="btn">{tr('Ma progression', 'My progress')}</Link>
      </header>

      {modules.length === 0 ? <div className="panel">{tr('Aucun module disponible pour l’instant.', 'No module available yet.')}</div> : (
        <div className="learn">
          <ol className="steps">
            {modules.map((m, i) => {
              const ok = done.has(m.id)
              const now = m.id === current?.id
              const desc = lang === 'en' && m.description_en ? m.description_en : m.description
              return (
                <li key={m.id} className={`step${ok ? ' done' : ''}${now ? ' now' : ''}`}>
                  <div className="step-n">{ok ? <Icon name="check" size={26} width={2.8} /> : i + 1}</div>
                  <div className="step-card">
                    <div><h2>{lang === 'en' && m.titre_en ? m.titre_en : m.titre}</h2>{desc && <p>{desc}</p>}</div>
                    <Link href={`/formation/modules/${m.slug || m.id}`} className={now ? 'btn btn-primary' : ok ? 'link' : 'btn'}>
                      {ok ? tr('Revoir', 'Review') : now && completed.length ? tr('Continuer', 'Continue') : tr('Commencer', 'Start')}
                    </Link>
                  </div>
                </li>
              )
            })}
          </ol>
          <aside className="score">
            <div className="score-n">{completed.length}/{modules.length}</div>
            <strong>{tr(completed.length > 1 ? 'modules validés' : 'module validé', 'modules completed')}</strong>
            <h2>{tr('Vos badges', 'Your badges')}</h2>
            <ul>
              {badges.map(b => (
                <li key={b.name}>
                  <span className={b.won ? 'medal won' : 'medal'}><Icon name={b.won ? 'check' : 'cap'} size={26} width={b.won ? 2.6 : 1.8} /></span>
                  <span>{b.name}<small>{b.won ? tr('Obtenu', 'Earned') : tr(`Encore ${b.left} module${b.left > 1 ? 's' : ''}`, `${b.left} module${b.left > 1 ? 's' : ''} to go`)}</small></span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  )
}
