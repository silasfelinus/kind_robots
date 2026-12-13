import type { CaptainId, CrewId } from './rules'

// Opening-credits billing for the selection screens: each captain and
// officer gets a sitcom freeze-frame with their name and the (entirely
// fictional) actor who plays them. Redshirts get a one-beat cameo card.

export type CastSubject = `captain-${CaptainId}` | `crew-${CrewId}`
export type GlanceDirection = 'left' | 'right' | 'up' | 'down'
export type CastCredit = { actor: string; billing: string }

export const CAPTAIN_CREDITS: Record<CaptainId, CastCredit> = {
  fluke: { actor: 'Barnaby Thistlewood', billing: 'STARRING' },
  vale: { actor: 'Juniper Okonkwo-Vance', billing: 'STARRING' },
  solace: { actor: 'Delphine Marchbanks', billing: 'STARRING' },
  rex: { actor: 'Brick Harrowgate', billing: 'STARRING' },
  quill: { actor: 'Lucius Morrow-Fenn', billing: 'STARRING' },
  ro: { actor: "Seraphine D'Aubigny", billing: 'STARRING' },
}

export const CREW_CREDITS: Record<CrewId, CastCredit> = {
  pell: { actor: 'Gus Okafor-Lind', billing: 'ALSO STARRING' },
  vela: { actor: 'Imelda Strand', billing: 'ALSO STARRING' },
  tess: { actor: 'Mina Hasegawa-Roe', billing: 'ALSO STARRING' },
  rue: { actor: 'Cassius Obi-Wren', billing: 'ALSO STARRING' },
  mox: { actor: 'Itself', billing: 'ALSO STARRING' },
  jex: { actor: 'Rafael Quintanilla-Moss', billing: 'ALSO STARRING' },
  sora: { actor: 'Thandiwe Ellery', billing: 'ALSO STARRING' },
  kivo: { actor: 'Wren Takoda', billing: 'ALSO STARRING' },
  taal: { actor: 'Augustin Pellerin', billing: 'ALSO STARRING' },
  brin: { actor: 'Saoirse Fennimore', billing: 'ALSO STARRING' },
  omi: { actor: 'Basalt Ivanova', billing: 'ALSO STARRING' },
  fen: { actor: 'Marcus Delacroix-Hale', billing: 'AND' },
}

export function castCredit(subject: CastSubject): CastCredit {
  return subject.startsWith('captain-')
    ? CAPTAIN_CREDITS[subject.slice(8) as CaptainId]
    : CREW_CREDITS[subject.slice(5) as CrewId]
}

const REDSHIRT_FIRST = [
  'Dorrit',
  'Tobias',
  'Marisol',
  'Augie',
  'Philippa',
  'Lyle',
  'Ottoline',
  'Rennick',
  'Cosima',
  'Hollis',
  'Bettina',
  'Quincy',
  'Ingrid',
  'Fitzwilliam',
  'Lupe',
  'Ezekiel',
] as const
const REDSHIRT_LAST = [
  'Pemberton-Oyelaran',
  'Glasswing',
  'Mbeki-Holt',
  'Farthingale',
  'Szabo-Reyes',
  'Underhill',
  'Castellanos-Pike',
  'Wainwright',
  'Okoro-Bell',
  'Lindqvist',
  'Ravensworth',
  'Duchamp-Ota',
] as const
const REDSHIRT_STINGS = [
  '(for now)',
  '(briefly)',
  '(contract: one episode)',
  '(please learn their name)',
  '(no relation to the last one)',
  '(stunt double on standby)',
] as const

function hash(text: string): number {
  let value = 2166136261
  for (const char of text) {
    value ^= char.charCodeAt(0)
    value = Math.imul(value, 16777619)
  }
  return value >>> 0
}

/** The cameo billing for a redshirt: stable per redshirt, never stored. */
export function redshirtCredit(id: string) {
  const seed = hash(id)
  return {
    billing: 'AND INTRODUCING',
    actor:
      REDSHIRT_FIRST[seed % REDSHIRT_FIRST.length]! +
      ' ' +
      REDSHIRT_LAST[(seed >>> 8) % REDSHIRT_LAST.length]!,
    sting: REDSHIRT_STINGS[(seed >>> 16) % REDSHIRT_STINGS.length]!,
  }
}

function nextRandom(seed: number) {
  let value = seed
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    return value / 4294967296
  }
}

/**
 * One beat of the Brady Bunch grid: who glances at whom. Neighbours on the
 * grid turn toward each other in pairs, now and then one of them glances at
 * someone who does not look back, and every fourth beat everyone faces the
 * camera. `columns` is the grid's live column count, so the choreography
 * follows the layout when the grid reflows.
 */
export function bradyGlances(
  count: number,
  columns: number,
  beat: number,
): (GlanceDirection | null)[] {
  const glances: (GlanceDirection | null)[] = Array.from(
    { length: count },
    () => null,
  )
  if (count < 2 || beat % 4 === 3) return glances
  const cols = Math.max(1, Math.min(columns, count))
  const random = nextRandom(hash('brady-' + beat))
  const toward = (from: number, to: number): GlanceDirection => {
    const dx = (to % cols) - (from % cols)
    const dy = Math.floor(to / cols) - Math.floor(from / cols)
    if (dx) return dx > 0 ? 'right' : 'left'
    return dy > 0 ? 'down' : 'up'
  }
  const neighbours = (index: number) =>
    [
      index % cols ? index - 1 : -1,
      (index + 1) % cols && index + 1 < count ? index + 1 : -1,
      index - cols,
      index + cols < count ? index + cols : -1,
    ].filter((other) => other >= 0)
  const pairs = Math.max(1, Math.floor(count / 5))
  for (let attempt = 0; attempt < pairs * 4; attempt++) {
    if (glances.filter(Boolean).length >= pairs * 2) break
    const first = Math.floor(random() * count)
    if (glances[first]) continue
    const options = neighbours(first).filter((other) => !glances[other])
    if (!options.length) continue
    const second = options[Math.floor(random() * options.length)]!
    glances[first] = toward(first, second)
    glances[second] = toward(second, first)
  }
  if (random() < 0.5) {
    const loner = Math.floor(random() * count)
    const options = neighbours(loner)
    if (!glances[loner] && options.length)
      glances[loner] = toward(
        loner,
        options[Math.floor(random() * options.length)]!,
      )
  }
  return glances
}
