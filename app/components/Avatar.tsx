export function initials(nom?: string | null) {
  return (nom || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?'
}

// Photo ronde, ou initiales si la photo manque. La teinte reste stable pour une même personne.
export default function Avatar({ id, nom, photo, size = 44 }: { id?: string; nom?: string | null; photo?: string | null; size?: number }) {
  const warm = (id || nom || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 2 === 0
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: warm ? '#FFE9D3' : '#E6E8EB', color: warm ? '#8A4200' : '#4A4E54', margin: 0 }}>
      {photo ? <img src={photo} alt="" width={size} height={size} /> : initials(nom)}
    </span>
  )
}
