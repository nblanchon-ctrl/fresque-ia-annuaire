'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import type { Animateur } from '@/lib/types'
import Link from 'next/link'
import { useLanguage } from '@/lib/i18n'
import Icon, { type IconName } from '@/app/components/Icon'

export default function VeillePage() {
  const { lang } = useLanguage()
  const [me, setMe] = useState<Animateur | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/'; return }
      const { data } = await supabase.from('animateurs').select('*').eq('id', user.id).single()
      setMe(data)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="container"><div className="empty"><p>Chargement…</p></div></div>

  const categories = [
    {
      href: '/veille/droit',
      icon: 'scale' as IconName,
      labelFr: 'Veille IA & Droit',
      labelEn: 'Legal Watch',
      descFr: "Réglementations, lois et actualités juridiques autour de l'IA.",
      descEn: 'Regulations, laws and legal news around AI.',
    },
    {
      href: '/veille/usage',
      icon: 'search' as IconName,
      labelFr: "Veille Cas d'usage IA",
      labelEn: 'AI Use Cases Watch',
      descFr: "Exemples concrets et retours d'expérience sur les usages de l'IA.",
      descEn: 'Concrete examples and feedback on AI use cases.',
    },
    {
      href: '/veille/rse',
      icon: 'leaf' as IconName,
      labelFr: 'Veille RSE & IA',
      labelEn: 'CSR & AI Watch',
      descFr: "Responsabilité sociale, impact environnemental et éthique de l'IA.",
      descEn: 'Social responsibility, environmental impact and AI ethics.',
    },
  ]

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{lang === 'en' ? 'AI Watch' : 'Veille IA'}</h1>
          <p>{lang === 'en' ? 'Stay up to date with AI news and regulations.' : 'Restez informé des actualités et réglementations IA.'}</p>
        </div>
      </header>
      <div className="panel" style={{ paddingBlock: 8 }}>
        <ul className="rows">
          {categories.map((c, i) => (
            <li key={c.href} style={i === 0 ? { border: 0 } : undefined}>
              <Link href={c.href} className="row" style={{ padding: '20px 0' }}>
                <span className="tile" style={{ width: 56, height: 56 }}><Icon name={c.icon} size={26} /></span>
                <span className="row-main"><span className="row-title" style={{ fontSize: 18 }}>{lang === 'en' ? c.labelEn : c.labelFr}</span><br /><span className="row-sub" style={{ fontSize: 15 }}>{lang === 'en' ? c.descEn : c.descFr}</span></span>
                <Icon name="right" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
