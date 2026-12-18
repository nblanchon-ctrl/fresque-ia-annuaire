'use client'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useLanguage } from '@/lib/i18n'
import Icon, { type IconName } from '@/app/components/Icon'

const TABS: { href: string; icon: IconName; fr: string; en: string }[] = [
  { href: '/crm', icon: 'briefcase', fr: 'Clients et prospects', en: 'Clients and prospects' },
  { href: '/crm/evenements', icon: 'calendar', fr: 'Événements', en: 'Events' },
  { href: '/crm/tdf', icon: 'map', fr: 'Tour de France', en: 'Tour de France' },
]

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || ''
  const { lang } = useLanguage()
  return (
    <>
      <nav className="tabs" aria-label={lang === 'en' ? 'CRM sections' : 'Sections du CRM'}>
        {TABS.map(t => {
          const on = t.href === '/crm' ? pathname === '/crm' || pathname.startsWith('/crm/clients') : pathname.startsWith(t.href)
          return <Link key={t.href} href={t.href} className={on ? 'active' : undefined} aria-current={on ? 'page' : undefined}><Icon name={t.icon} />{lang === 'en' ? t.en : t.fr}</Link>
        })}
      </nav>
      {children}
    </>
  )
}
