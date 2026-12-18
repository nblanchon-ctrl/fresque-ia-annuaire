import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Supprime le compte de connexion ET la fiche animateur (admins uniquement).
export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
    if (!token) return NextResponse.json({ error: 'Session requise.' }, { status: 401 })

    const { userId } = await req.json()
    if (typeof userId !== 'string' || !UUID.test(userId)) {
      return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 })
    }
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Configuration serveur incomplète : clé service_role manquante.' }, { status: 503 })
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    const supabaseAuth = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth })
    const supabaseAdmin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth })

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'Session invalide. Reconnectez-vous.' }, { status: 401 })

    const { data: requester, error: roleError } = await supabaseAdmin
      .from('animateurs').select('is_admin').eq('id', user.id).maybeSingle()
    if (roleError) return NextResponse.json({ error: 'Vérification des droits impossible.' }, { status: 503 })
    if (requester?.is_admin !== true) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 })
    if (user.id.toLowerCase() === userId.toLowerCase()) {
      return NextResponse.json({ error: 'Vous ne pouvez pas supprimer votre propre compte ici.' }, { status: 400 })
    }

    // 1. Compte de connexion. Une fiche créée à la main n'en a pas : 404 accepté.
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)
    if (deleteError && deleteError.status !== 404) {
      console.error('Delete user: auth deletion failed', { status: deleteError.status, code: deleteError.code })
      return NextResponse.json({ error: 'Suppression du compte impossible. Son accès est toujours actif.' }, { status: 500 })
    }

    // 2. Fiche annuaire, si elle n'a pas déjà disparu avec le compte.
    const { error: profileError } = await supabaseAdmin.from('animateurs').delete().eq('id', userId)
    if (profileError) {
      console.error('Delete user: profile deletion failed', { code: profileError.code })
      return NextResponse.json({ error: 'Accès supprimé, mais la fiche n’a pas pu être effacée.' }, { status: 500 })
    }
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 })
  }
}
