'use client'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

export type NotifType = 'veille' | 'agenda' | 'crm'
type Counts = Record<NotifType, number>
type Recent = { id: string; type: NotifType; titre: string; contenu: string | null; lien: string | null }
type Ctx = { counts: Counts; permission: NotificationPermission | 'unsupported'; enable: () => Promise<void> }

const ZERO: Counts = { veille: 0, agenda: 0, crm: 0 }
const SECTIONS: [string, NotifType][] = [['/agenda', 'agenda'], ['/veille', 'veille'], ['/crm', 'crm']]
const LABELS: Record<NotifType, string> = { veille: 'Veille IA', agenda: 'Agenda', crm: 'CRM' }
const POLL_MS = 60_000
// Au-delà, on considère que la personne revient : les pastilles suffisent, pas de rafale d'alertes.
const AWAY_MS = 10 * 60_000

const NotifContext = createContext<Ctx>({ counts: ZERO, permission: 'unsupported', enable: async () => {} })
export const useNotifications = () => useContext(NotifContext)

async function showAlert(title: string, options: NotificationOptions & { data?: { url: string } }) {
  // Sur Android, seul le service worker peut afficher une notification.
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) { await reg.showNotification(title, options); return }
  } catch {}
  try { new Notification(title, options) } catch {}
}

function readStore(key: string): { at: number; ids: string[] } | null {
  try { return JSON.parse(localStorage.getItem(key) || 'null') } catch { return null }
}

export function NotificationProvider({ userId, children }: { userId: string | null; children: React.ReactNode }) {
  const pathname = usePathname() || ''
  const [counts, setCounts] = useState<Counts>(ZERO)
  const [permission, setPermission] = useState<Ctx['permission']>('unsupported')
  const section = SECTIONS.find(([path]) => pathname === path || pathname.startsWith(path + '/'))?.[1]
  const sectionRef = useRef(section)
  sectionRef.current = section
  const running = useRef(false)
  const again = useRef(false)

  const refresh = useCallback(async () => {
    if (!userId) return
    if (running.current) { again.current = true; return }
    running.current = true
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json() as Counts & { recent: Recent[] }
      const next: Counts = { veille: data.veille, agenda: data.agenda, crm: data.crm }

      const key = `fresque-notifs-${userId}`
      const store = readStore(key)
      const recent = data.recent || []
      const isFresh = !!store && Date.now() - store.at < AWAY_MS
      const unseen = isFresh ? recent.filter(n => !store!.ids.includes(n.id)) : []
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), ids: recent.map(n => n.id) })) } catch {}
      if ('Notification' in window && Notification.permission === 'granted') {
        for (const n of unseen.slice(0, 3)) {
          await showAlert(`${LABELS[n.type]} : ${n.titre}`, {
            body: n.contenu || '', icon: '/icons/icon-192.png', tag: `fresque-${n.id}`, data: { url: n.lien || `/${n.type}` },
          })
        }
      }

      // La rubrique ouverte à l'écran est considérée comme lue.
      const current = sectionRef.current
      if (current && next[current] > 0 && document.visibilityState === 'visible') {
        const read = await fetch('/api/notifications', {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: current }),
        })
        if (read.ok) next[current] = 0
      }
      setCounts(next)
    } catch {
      // Hors ligne : on réessaiera au prochain passage.
    } finally {
      running.current = false
      if (again.current) { again.current = false; refresh() }
    }
  }, [userId])

  useEffect(() => { refresh() }, [refresh, section])

  useEffect(() => {
    if ('Notification' in window) setPermission(Notification.permission)
    const timer = window.setInterval(refresh, POLL_MS)
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [refresh])

  const enable = useCallback(async () => {
    if (!('Notification' in window)) return
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      await showAlert('Alertes activées', {
        body: 'Vous serez prévenu ici tant que l’application est ouverte.', icon: '/icons/icon-192.png', tag: 'fresque-test', data: { url: '/annuaire' },
      })
    }
  }, [])

  return <NotifContext.Provider value={{ counts, permission, enable }}>{children}</NotifContext.Provider>
}
