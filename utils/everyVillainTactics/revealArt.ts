import type { ComicIntro } from '../cometAcademy/comicIntroductions'

/**
 * Private DONE ArtImages from Conductor's First Bell and 2026-11-13
 * fighter-reveal ledgers: 12 original and 83 additional paintings.
 * Only Contingency's villain uses its already-shipped public Prom poster.
 */
export const PAINTED_EVT_REVEAL_ART: Readonly<Record<string, number>> = {
  'accident-fire:hero': 270741,
  'accident-fire:villain': 270742,
  'accident-air:hero': 270747,
  'accident-air:villain': 270748,
  'accident-earth:hero': 271955,
  'accident-earth:villain': 271956,
  'accident-water:hero': 271957,
  'accident-water:villain': 271958,
  'accident-discipline:hero': 271959,
  'accident-discipline:villain': 271960,
  'accident-genius:hero': 271961,
  'accident-genius:villain': 271962,
  'accident-birthright:hero': 271963,
  'accident-birthright:villain': 271964,
  'accident-social:hero': 271965,
  'accident-social:villain': 271966,
  'mutant-fire:hero': 271967,
  'mutant-fire:villain': 271968,
  'mutant-air:hero': 271969,
  'mutant-air:villain': 271970,
  'mutant-earth:hero': 270745,
  'mutant-earth:villain': 270746,
  'mutant-water:hero': 271971,
  'mutant-water:villain': 271972,
  'mutant-discipline:hero': 271973,
  'mutant-discipline:villain': 271974,
  'mutant-genius:hero': 271975,
  'mutant-birthright:hero': 271976,
  'mutant-birthright:villain': 271977,
  'mutant-social:hero': 271978,
  'mutant-social:villain': 271979,
  'tech-fire:hero': 270749,
  'tech-fire:villain': 270750,
  'tech-air:hero': 271980,
  'tech-air:villain': 271981,
  'tech-earth:hero': 271982,
  'tech-earth:villain': 271983,
  'tech-water:hero': 271984,
  'tech-water:villain': 271985,
  'tech-discipline:hero': 271986,
  'tech-discipline:villain': 271987,
  'tech-genius:hero': 270743,
  'tech-genius:villain': 270744,
  'tech-birthright:hero': 271988,
  'tech-birthright:villain': 271989,
  'tech-social:hero': 271990,
  'tech-social:villain': 271991,
  'magic-fire:hero': 271992,
  'magic-fire:villain': 271993,
  'magic-air:hero': 271994,
  'magic-air:villain': 271995,
  'magic-earth:hero': 271996,
  'magic-earth:villain': 271997,
  'magic-water:hero': 271998,
  'magic-water:villain': 271999,
  'magic-discipline:hero': 272000,
  'magic-discipline:villain': 272001,
  'magic-genius:hero': 272002,
  'magic-genius:villain': 272003,
  'magic-birthright:hero': 272004,
  'magic-birthright:villain': 272005,
  'magic-social:hero': 270751,
  'magic-social:villain': 270752,
  'alien-fire:hero': 272006,
  'alien-fire:villain': 272007,
  'alien-air:hero': 272008,
  'alien-air:villain': 272009,
  'alien-earth:hero': 272010,
  'alien-earth:villain': 272011,
  'alien-water:hero': 272012,
  'alien-water:villain': 272013,
  'alien-discipline:hero': 272014,
  'alien-discipline:villain': 272015,
  'alien-genius:hero': 272016,
  'alien-genius:villain': 272017,
  'alien-birthright:hero': 272018,
  'alien-birthright:villain': 272019,
  'alien-social:hero': 272020,
  'alien-social:villain': 272021,
  'psychic-fire:hero': 272022,
  'psychic-fire:villain': 272023,
  'psychic-air:hero': 272024,
  'psychic-air:villain': 272025,
  'psychic-earth:hero': 272026,
  'psychic-earth:villain': 272027,
  'psychic-water:hero': 272028,
  'psychic-water:villain': 272029,
  'psychic-discipline:hero': 272030,
  'psychic-discipline:villain': 272031,
  'psychic-genius:hero': 272032,
  'psychic-genius:villain': 272033,
  'psychic-birthright:hero': 272034,
  'psychic-birthright:villain': 272035,
  'psychic-social:hero': 272036,
  'psychic-social:villain': 272037,
}

/**
 * Original support-cast introductions from the 47-lieutenant and 47-crew
 * Comfy batches, plus existing Mags Hardpan (257611) and Warren Wreckers
 * (257626, Nova Comic style check). The latter still has an independent
 * preferred-checkpoint ArtJob pending in the Conductor source ledger.
 */
export const PAINTED_EVT_SUPPORT_ART: Readonly<Record<string, number>> = {
  'accident-fire:lieutenant': 272038,
  'accident-fire:henchman': 272085,
  'accident-air:lieutenant': 272039,
  'accident-air:henchman': 272086,
  'accident-earth:lieutenant': 257611,
  'accident-earth:henchman': 257626,
  'accident-water:lieutenant': 272040,
  'accident-water:henchman': 272087,
  'accident-discipline:lieutenant': 272041,
  'accident-discipline:henchman': 272088,
  'accident-genius:lieutenant': 272042,
  'accident-genius:henchman': 272089,
  'accident-birthright:lieutenant': 272043,
  'accident-birthright:henchman': 272090,
  'accident-social:lieutenant': 272044,
  'accident-social:henchman': 272091,
  'mutant-fire:lieutenant': 272045,
  'mutant-fire:henchman': 272092,
  'mutant-air:lieutenant': 272046,
  'mutant-air:henchman': 272093,
  'mutant-earth:lieutenant': 272047,
  'mutant-earth:henchman': 272094,
  'mutant-water:lieutenant': 272048,
  'mutant-water:henchman': 272095,
  'mutant-discipline:lieutenant': 272049,
  'mutant-discipline:henchman': 272096,
  'mutant-genius:lieutenant': 272050,
  'mutant-genius:henchman': 272097,
  'mutant-birthright:lieutenant': 272051,
  'mutant-birthright:henchman': 272098,
  'mutant-social:lieutenant': 272052,
  'mutant-social:henchman': 272099,
  'tech-fire:lieutenant': 272053,
  'tech-fire:henchman': 272100,
  'tech-air:lieutenant': 272054,
  'tech-air:henchman': 272101,
  'tech-earth:lieutenant': 272055,
  'tech-earth:henchman': 272102,
  'tech-water:lieutenant': 272056,
  'tech-water:henchman': 272103,
  'tech-discipline:lieutenant': 272057,
  'tech-discipline:henchman': 272104,
  'tech-genius:lieutenant': 272058,
  'tech-genius:henchman': 272105,
  'tech-birthright:lieutenant': 272059,
  'tech-birthright:henchman': 272106,
  'tech-social:lieutenant': 272060,
  'tech-social:henchman': 272107,
  'magic-fire:lieutenant': 272061,
  'magic-fire:henchman': 272108,
  'magic-air:lieutenant': 272062,
  'magic-air:henchman': 272109,
  'magic-earth:lieutenant': 272063,
  'magic-earth:henchman': 272110,
  'magic-water:lieutenant': 272064,
  'magic-water:henchman': 272111,
  'magic-discipline:lieutenant': 272065,
  'magic-discipline:henchman': 272112,
  'magic-genius:lieutenant': 272066,
  'magic-genius:henchman': 272113,
  'magic-birthright:lieutenant': 272067,
  'magic-birthright:henchman': 272114,
  'magic-social:lieutenant': 272068,
  'magic-social:henchman': 272115,
  'alien-fire:lieutenant': 272069,
  'alien-fire:henchman': 272116,
  'alien-air:lieutenant': 272070,
  'alien-air:henchman': 272117,
  'alien-earth:lieutenant': 272071,
  'alien-earth:henchman': 272118,
  'alien-water:lieutenant': 272072,
  'alien-water:henchman': 272119,
  'alien-discipline:lieutenant': 272073,
  'alien-discipline:henchman': 272120,
  'alien-genius:lieutenant': 272074,
  'alien-genius:henchman': 272121,
  'alien-birthright:lieutenant': 272075,
  'alien-birthright:henchman': 272122,
  'alien-social:lieutenant': 272076,
  'alien-social:henchman': 272123,
  'psychic-fire:lieutenant': 272077,
  'psychic-fire:henchman': 272124,
  'psychic-air:lieutenant': 272078,
  'psychic-air:henchman': 272125,
  'psychic-earth:lieutenant': 272079,
  'psychic-earth:henchman': 272126,
  'psychic-water:lieutenant': 272080,
  'psychic-water:henchman': 272127,
  'psychic-discipline:lieutenant': 272081,
  'psychic-discipline:henchman': 272128,
  'psychic-genius:lieutenant': 272082,
  'psychic-genius:henchman': 272129,
  'psychic-birthright:lieutenant': 272083,
  'psychic-birthright:henchman': 272130,
  'psychic-social:lieutenant': 272084,
  'psychic-social:henchman': 272131,
}

/**
 * Every comic popup resolves its own actor and role, not the lead villain's
 * face. Private ArtImages load using the authenticated tactics art store;
 * failed fetches keep the established public Prom artwork fallback.
 */
export function paintedCrewArtId(unit: {
  identity: string
  maxHp: number
  henchmanName?: string
  lieutenantName?: string
}): number | null {
  if (unit.maxHp !== 1 || !unit.henchmanName || unit.lieutenantName) return null
  return PAINTED_EVT_SUPPORT_ART[unit.identity + ':henchman'] ?? null
}

export function paintedLieutenantArtId(unit: {
  identity: string
  maxHp: number
  lieutenantName?: string
}): number | null {
  if (!unit.lieutenantName || unit.maxHp !== 4) return null
  return PAINTED_EVT_SUPPORT_ART[unit.identity + ':lieutenant'] ?? null
}

export function paintedRevealArtId(
  intro: Pick<ComicIntro, 'key' | 'role'> | null,
): number | null {
  if (!intro) return null
  if (intro.role === 'hero' || intro.role === 'villain')
    return PAINTED_EVT_REVEAL_ART[intro.key] ?? null
  if (intro.role === 'henchman' || intro.role === 'lieutenant')
    return PAINTED_EVT_SUPPORT_ART[intro.key] ?? null
  return null
}
