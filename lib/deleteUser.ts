import { createClient } from '@/lib/supabase'

// Renvoie null si tout s'est bien passé, sinon le message d'erreur.
export async function deleteUser(userId: string): Promise<string | null> {
  try {
    const { data: { session }, error } = await createClient().auth.refreshSession()
    if (error || !session) return 'Session expirée. Reconnectez-vous.'
    const res = await fetch('/admin/delete-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ userId }),
    })
    const data = await res.json().catch(() => null)
    return res.ok && data?.success ? null : data?.error || `Erreur serveur (${res.status}).`
  } catch {
    return 'Erreur réseau : suppression non confirmée.'
  }
}
