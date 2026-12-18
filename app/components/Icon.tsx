const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.5 2.8-6 6.5-6s6.5 2.5 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2.2.8 3.5 2.8 3.5 5.5',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  briefcase: 'M3 8h18v12H3zM8 8V5h8v3M3 13h18',
  news: 'M4 4h12v16H4zM16 9h4v9a2 2 0 01-4 0M7 8h6M7 12h6M7 16h4',
  cap: 'M2 9l10-5 10 5-10 5zM6 11.5V17c2 2 10 2 12 0v-5.5',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
  folder: 'M3 6h7l2 2h9v11H3z',
  cards: 'M8 4h11v13H8zM5 8v12h10',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  mail: 'M3 6h18v13H3zM3 7l9 7 9-7',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  bell: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  scale: 'M12 4v16M7 20h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z',
  leaf: 'M5 19c0-9 5-14 15-14 0 10-5 14-12 14M5 21c1-5 4-8 8-10',
  logout: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',
} as const

export type IconName = keyof typeof PATHS

export default function Icon({ name, size = 20, width = 1.8 }: { name: IconName; size?: number; width?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <path d={PATHS[name]} />
    </svg>
  )
}
