import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

const TYPES = ['veille', 'agenda', 'crm'] as const
type NotifType = typeof TYPES[number]
const isType = (v: unknown): v is NotifType => TYPES.includes(v as NotifType)

type Notif = { id: string; type: NotifType; titre: string; contenu: string | null; lien: string | null; created_by: string | null; created_at?: string }

async function getSupabase() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        // Indispensable : sans cela, une session renouvelée ici serait perdue par le navigateur.
        setAll: (list: { name: string; value: string; options: CookieOptions }[]) => list.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
      },
    }
  )
}

type Client = Awaited<ReturnType<typeof getSupabase>>

// Non lues, hors notifications créées par la personne elle-même ou antérieures à son inscription.
async function unread(supabase: Client, user: { id: string; created_at?: string }) {
  const [all, read] = await Promise.all([
    supabase.from('notifications').select('*'),
    supabase.from('notification_lectures').select('notification_id').eq('animateur_id', user.id),
  ])
  if (all.error) throw all.error
  if (read.error) throw read.error
  const readIds = new Set((read.data || []).map(l => l.notification_id))
  const since = user.created_at ? Date.parse(user.created_at) : 0
  return ((all.data || []) as Notif[]).filter(n =>
    !readIds.has(n.id) && n.created_by !== user.id && !(n.created_at && Date.parse(n.created_at) < since)
  )
}

function failure(where: string, err: unknown) {
  console.error(`Notifications ${where}:`, err)
  return NextResponse.json({ error: 'Notifications indisponibles.' }, { status: 500 })
}

// POST — enregistrer une notification
export async function POST(req: NextRequest) {
  try {
    const supabase = await getSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

    const { type, titre, contenu, lien } = await req.json()
    if (!isType(type) || typeof titre !== 'string' || !titre.trim()) {
      return NextResponse.json({ error: 'type et titre requis' }, { status: 400 })
    }
    const { error } = await supabase.from('notifications').insert({
      type,
      titre: titre.trim().slice(0, 200),
      contenu: typeof contenu === 'string' && contenu ? contenu.slice(0, 500) : null,
      // Uniquement un lien interne à l'application.
      lien: typeof lien === 'string' && /^\/(?![\/\\])/.test(lien) ? lien.slice(0, 300) : null,
      created_by: user.id,
    })
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (err) {
    return failure('POST', err)
  }
}

// GET — compteurs de non lues et dernières notifications à signaler
export async function GET() {
  try {
    const supabase = await getSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

    const items = await unread(supabase, user)
    const count = (type: NotifType) => items.filter(n => n.type === type).length
    return NextResponse.json({
      veille: count('veille'), agenda: count('agenda'), crm: count('crm'),
      recent: items.map(({ id, type, titre, contenu, lien }) => ({ id, type, titre, contenu, lien })),
    })
  } catch (err) {
    return failure('GET', err)
  }
}

// PATCH — marquer une rubrique comme lue
export async function PATCH(req: NextRequest) {
  try {
    const supabase = await getSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

    const { type } = await req.json()
    if (!isType(type)) return NextResponse.json({ error: 'type invalide' }, { status: 400 })

    const rows = (await unread(supabase, user)).filter(n => n.type === type)
      .map(n => ({ notification_id: n.id, animateur_id: user.id }))
    if (rows.length > 0) {
      const { error } = await supabase.from('notification_lectures').insert(rows)
      // Déjà lue dans un autre onglet : on enregistre les autres une par une.
      if (error?.code === '23505') {
        for (const row of rows) {
          const { error: one } = await supabase.from('notification_lectures').insert(row)
          if (one && one.code !== '23505') throw one
        }
      } else if (error) throw error
    }
    return NextResponse.json({ success: true })
  } catch (err) {
    return failure('PATCH', err)
  }
}
