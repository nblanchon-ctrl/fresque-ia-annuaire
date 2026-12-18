// Prévient les autres membres d'un ajout (veille, agenda, CRM).
// L'API enregistre la notification ; chaque membre la reçoit dans son app ouverte.
export async function sendNotification(notification: {
  type: 'veille' | 'agenda' | 'crm'
  titre: string
  contenu?: string
  lien?: string
}): Promise<boolean> {
  try {
    const res = await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notification),
      keepalive: true,
    })
    if (!res.ok) console.error('Notification non enregistrée', res.status)
    return res.ok
  } catch (e) {
    console.error('Notification non enregistrée', e)
    return false
  }
}
