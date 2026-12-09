import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfCityGame } from './cityGame'
import { sfFinalDossier } from './cityNews'
import { SF_NPC_DECK } from './deck'
import type { sfLegacyView } from './legacyRun'

export const SF_SCRAPBOOK_KEY = 'kr-superfamous-scrapbook-v1'
export const SF_SCRAPBOOK_LIMIT = 40
export interface SfScrapbookPage {
  id: string
  mode: 'city' | 'legacy' | 'online'
  identity: SignaturePowerId
  form: 1 | 2 | 3
  face: 'hero' | 'villain'
  renown: number
  placement: number
  ending: string
  villains: SignaturePowerId[]
  headlines: string[]
  cast: string[]
}
const identities = new Set<string>(SF_NPC_DECK.map((npc) => npc.signature))
const endings = new Set([
  'city-saved',
  'city-lost',
  'hero-icon',
  'villain-icon',
  'wild-card',
])
const validId = (value: unknown): value is SignaturePowerId =>
  typeof value === 'string' && identities.has(value)

export function sfScrapbookPage(
  game: SfCityGame,
  seed: number,
  legacy: ReturnType<typeof sfLegacyView> | null = null,
): SfScrapbookPage | null {
  if (legacy && !legacy.ending) return null
  const dossier = sfFinalDossier(game).find((entry) => entry.seat === 0)
  if (!dossier || !game.finale) return null
  const mode = legacy ? 'legacy' : 'city'
  return {
    id: [mode, seed, dossier.identity].join(':'),
    mode,
    identity: dossier.identity,
    form: dossier.form,
    face: game.powers[0]?.face === 'villain' ? 'villain' : 'hero',
    renown: legacy
      ? legacy.chapters.reduce((sum, chapter) => sum + chapter.renown, 0)
      : dossier.renown,
    placement: dossier.placement,
    ending:
      legacy?.ending ?? (game.finale.stopped ? 'city-saved' : 'city-lost'),
    villains: legacy
      ? legacy.chapters.map((chapter) => chapter.boss)
      : [game.villain.boss],
    headlines: legacy
      ? legacy.chapters.map((chapter) => chapter.headline)
      : [
          dossier.won + ' locations won',
          dossier.cleared + ' threats cleared',
          dossier.contribution + ' finale contribution',
        ],
    cast: dossier.cast.map((entry) => entry.role + ': ' + entry.name),
  }
}

const strings = (value: unknown, max: number): string[] =>
  Array.isArray(value)
    ? value
        .filter(
          (entry): entry is string =>
            typeof entry === 'string' && entry.length <= 240,
        )
        .slice(0, max)
    : []
export function sfReadScrapbook(raw: unknown): SfScrapbookPage[] {
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(raw)) return []
  const pages: SfScrapbookPage[] = []
  for (const item of raw.slice(0, SF_SCRAPBOOK_LIMIT)) {
    if (!item || typeof item !== 'object') continue
    const p = item as Record<string, unknown>
    if (
      typeof p.id !== 'string' ||
      !/^((city|legacy):\d+|online:[a-z0-9-]{36}):[a-z-]+$/i.test(p.id) ||
      pages.some((page) => page.id === p.id) ||
      (p.mode !== 'city' && p.mode !== 'legacy' && p.mode !== 'online') ||
      !validId(p.identity) ||
      !p.id.startsWith(p.mode + ':') ||
      !p.id.endsWith(':' + p.identity) ||
      (p.form !== 1 && p.form !== 2 && p.form !== 3) ||
      (p.face !== 'hero' && p.face !== 'villain') ||
      typeof p.renown !== 'number' ||
      !Number.isSafeInteger(p.renown) ||
      p.renown < 0 ||
      typeof p.placement !== 'number' ||
      !Number.isInteger(p.placement) ||
      p.placement < 1 ||
      p.placement > 5 ||
      typeof p.ending !== 'string' ||
      !endings.has(p.ending)
    )
      continue
    const villains = Array.isArray(p.villains)
      ? p.villains.filter(validId).slice(0, 3)
      : []
    if (!villains.length) continue
    pages.push({
      id: p.id,
      mode: p.mode,
      identity: p.identity,
      form: p.form,
      face: p.face,
      renown: p.renown,
      placement: p.placement,
      ending: p.ending,
      villains,
      headlines: strings(p.headlines, 3),
      cast: strings(p.cast, 4),
    })
  }
  return pages
}
export function sfAddScrapbookPage(
  pages: readonly SfScrapbookPage[],
  page: SfScrapbookPage,
): SfScrapbookPage[] {
  if (pages.some((entry) => entry.id === page.id)) return [...pages]
  return [page, ...pages].slice(0, SF_SCRAPBOOK_LIMIT)
}
// Shared save registry owns this key; never load a page into a live match.
export function sfArchivePage(page: SfScrapbookPage | null): boolean {
  if (!page) return true
  try {
    const pages = sfReadScrapbook(localStorage.getItem(SF_SCRAPBOOK_KEY))
    if (!pages.some((entry) => entry.id === page.id))
      localStorage.setItem(
        SF_SCRAPBOOK_KEY,
        JSON.stringify(sfAddScrapbookPage(pages, page)),
      )
    return true
  } catch {
    return false
  }
}
