/**
 * Shared save and load for the non-arcade games (Silas, 2026-12-01 PT: "I would
 * like each game to share save load").
 *
 * A game adopts the shared save by REGISTERING here; it does not fork a route
 * or a store. A registration names the browser-storage keys that make up the
 * game's progress on a device. The shared layer snapshots those keys into one
 * envelope, keeps it in the signed-in player's account
 * (`/api/game-saves/<slug>`, the existing ArcadeCabinetSave table, no schema
 * change) and restores it on another device. Each game's own loader still
 * validates what it reads, exactly as it does for its local saves today.
 *
 * Games that already keep an account save through their own route (Bespoke
 * Abode, Crystal Street, Deepheart, MONSTRIQUE, The Ruler Is Hooked, Kind
 * Tarot, Save the Plumber, Space Couch, Zuzu Gamebook, Slime City) are not
 * registered here: they are already saved across devices, and moving them is
 * a separate, per-game change. Cthulhuquarium's tank lives on the server; it
 * registers only its quest progress, which has no other way across devices.
 */
import { ORIGIN_GATES_KEY } from '../cometAcademy/originGates'
import { BHOP_KEYS } from '../bhopRing/save'
import { questStorageKey } from '../quests/registry'
import { MEMORY_PROGRESS_KEYS } from '../memoryDungeon/resetProgress'
import { SOLO_RUN_SAVE_KEY } from '../checkmateChaos/rogueliteSave'
import { SCRAPBOOK_KEY } from '../checkmateChaos/scrapbook'
import { EMPEROR_STORAGE_KEYS } from '../emperorOfDust/fortress/storageKeys'
import { BOG_WITCH_SAVE_KEYS } from '../bogWitch/progress'
import { ATLAS_SAVED_KEY } from '../timelineOfEverything/savedKey'

export type GameSaveSpec = {
  /** Conductor project slug; also the route parameter. */
  slug: string
  title: string
  /** Exact browser-storage keys that hold this game's progress. */
  keys: readonly string[]
  /** Key families (save slots, per-item records): every key with this prefix. */
  prefixes?: readonly string[]
  /** Upper bound for the whole envelope, in bytes. */
  maxBytes?: number
  /** Keep local device data separate for each account and guest. */
  accountScoped?: boolean
}

export const DEFAULT_GAME_SAVE_BYTES = 512 * 1024

const specs: GameSaveSpec[] = [
  {
    slug: 'bog-witch',
    title: 'Bog Witch',
    keys: Object.values(BOG_WITCH_SAVE_KEYS),
    accountScoped: true,
  },
  {
    slug: 'rainbow-bullet-hell-space-princess',
    title: 'Rainbow Bullet Hell Space Princess quests',
    // Flight checkpoints and Hangar slots already use account-scoped Arcade saves.
    keys: [questStorageKey('rainbow-bullet-hell-space-princess')],
    accountScoped: true,
  },
  {
    slug: 'bhop-ring',
    title: 'Bhop Ring',
    keys: [...Object.values(BHOP_KEYS), questStorageKey('bhop-ring')],
  },
  {
    slug: 'checkmate-chaos',
    title: 'Checkmate Chaos',
    keys: [
      SOLO_RUN_SAVE_KEY,
      SCRAPBOOK_KEY,
      questStorageKey('checkmate-chaos'),
      'kr-checkmate-local-chess-v1',
      'kr-checkmate-local-cards-v1',
      'kr-checkmate-settings-v1',
      'kr-checkmate-story-v1',
    ],
  },
  {
    slug: 'memory-dungeon',
    title: 'Memory Dungeon',
    keys: [...MEMORY_PROGRESS_KEYS, questStorageKey('memory-dungeon')],
  },
  {
    slug: 'comet-city-academy',
    title: 'Prom of Doom',
    keys: [
      'comet-city-academy-slice-v1',
      'comet-city-academy-yearbook-v1',
      'comet-city-academy-dossiers-v1',
      'comet-city-academy-terms-v1',
      'comet-city-academy-settings-v1',
      ORIGIN_GATES_KEY,
      questStorageKey('comet-city-academy'),
    ],
  },
  {
    slug: 'every-villain-tactics',
    title: 'Every Villain Tactics',
    keys: [
      'kr-playbook-kit-every-villain-tactics-v1',
      ORIGIN_GATES_KEY,
      questStorageKey('every-villain-tactics'),
    ],
    // Save slots, settings, scrapbook, the Crossfire journal and stage drafts.
    prefixes: ['kr-every-villain-tactics:'],
  },
  {
    slug: 'superfamous',
    title: 'Superfamous',
    keys: [
      'kr-superfamous-settings-v1',
      'kr-superfamous-profile-v1',
      'kr-superfamous-match-v1',
      'kr-superfamous-city-v2',
      'kr-superfamous-legacy-v1',
      'kr-superfamous-scrapbook-v1',
      questStorageKey('superfamous'),
    ],
  },
  {
    slug: 'zuzu-shifting-lands',
    title: 'Zuzu: Shifting Lands',
    // The journey ledger (v10 and every older version it still reads), the
    // Homestead workshop, both scrapbooks and presentation settings.
    keys: [questStorageKey('zuzu-shifting-lands')],
    prefixes: ['kr.shiftingLands.'],
    // A journey ledger may grow to 700 KB before the game refuses to save it.
    maxBytes: 1024 * 1024,
  },
  {
    slug: 'shifting-desks',
    title: 'Downward Mobility',
    // stores/shiftingDesksStore.ts, utils/shiftingDesks/preferences.ts and
    // utils/shiftingDesks/artStyles.ts own these keys.
    keys: [
      'shifting-desks-run-v1',
      'shifting-desks-envelope-opened-v1',
      'shifting-desks-outcomes-v1',
      'shifting-desks-endings-v1',
      'shifting-desks-rewards-v1',
      'shifting-desks-posthumous-affairs-v1',
      'shifting-desks-settings-v1',
      'shifting-desks-art-style-v3',
      questStorageKey('shifting-desks'),
    ],
  },
  {
    slug: 'emperor-of-dust',
    title: 'Emperor of Dust',
    // Autosave, the three Chronicle slots, Codex, relic vault, legacy,
    // scrapbook, the intro mark and reading/sound settings.
    keys: [...EMPEROR_STORAGE_KEYS, questStorageKey('emperor-of-dust')],
    // A finished 50-day reign packs to about 160 KB; the autosave and all
    // three slots can each hold one, so the default 512 KB is too small.
    maxBytes: 2 * 1024 * 1024,
  },
  {
    slug: 'ecotone',
    title: 'Weird Humboldt: Ecotone',
    keys: [
      'kr.ecotone.run.v1',
      'kr.ecotone.endings.v1',
      'kr.ecotone.cases.v1',
      'kr.ecotone.undo.v1',
      'kr.ecotone.manual-saves.v1',
      'kr.ecotone.runs.v1',
      'kr.ecotone.display.v1',
      'ecotone-art-style-v1',
      questStorageKey('ecotone'),
    ],
    maxBytes: 2 * 1024 * 1024,
  },
  {
    slug: 'cthulhuquarium',
    title: 'Cthulhuquarium',
    // The tank itself is server-authoritative (/api/aquarium); only the
    // shared quest board's device progress needs carrying.
    keys: [questStorageKey('cthulhuquarium')],
  },
  {
    slug: 'timeline-of-everything',
    title: 'A Timeline of Everything',
    // Only the saved events travel; map and filter settings stay per device.
    keys: [ATLAS_SAVED_KEY],
  },
]

export const GAME_SAVES: Readonly<Record<string, GameSaveSpec>> =
  Object.fromEntries(specs.map((spec) => [spec.slug, spec]))

export const gameSaveBySlug = (slug: string): GameSaveSpec | null =>
  Object.hasOwn(GAME_SAVES, slug) ? GAME_SAVES[slug]! : null

/**
 * The account row for a shared save. The prefix keeps it apart from the rows
 * older per-game routes own under the bare slug. The column holds 40 characters.
 */
export const gameSaveAccountSlug = (slug: string) => 'gs:' + slug

export const gameSaveOwnsKey = (spec: GameSaveSpec, key: string): boolean =>
  spec.keys.includes(key) ||
  (spec.prefixes ?? []).some((prefix) => key.startsWith(prefix))
