// Silas, 2026-11-29 PT: "remove journey mode from the game, including
// references in quests or achievements and nav, it's just not fun and it's
// confusing. It may return under a different look later, go ahead and keep
// the infrastructure, but we don't want the users to access it."
//
// JOURNEY (the crew stories, the city map, its rivals and contracts) stays in
// the code base, its saves untouched, but no screen, tab, quest or
// achievement leads to it while this is false. Flip it to bring it back,
// together with SLIME_CITY_JOURNEY_ACHIEVEMENTS and SHELVED_JOURNEY_MISSIONS.

export const SLIME_JOURNEY_OPEN: boolean = false

/** Screens that belong to JOURNEY. */
export const JOURNEY_VIEWS = ['campaign', 'city'] as const

/** Clash launches that only JOURNEY starts. */
export const JOURNEY_CLASH_KINDS = ['campaign', 'rival', 'contract'] as const

export function isJourneyView(view: string): boolean {
  return (JOURNEY_VIEWS as readonly string[]).includes(view)
}

export function isJourneyClash(kind: string): boolean {
  return (JOURNEY_CLASH_KINDS as readonly string[]).includes(kind)
}
