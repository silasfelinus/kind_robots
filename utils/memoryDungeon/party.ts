import { partyShiftCells, type CombatState, type CombatAction } from './combat'

/** Earned expedition loadout. Never derive recruitment from editable loadout IDs. */
export type CompanionId =
  'pip' | 'knight' | 'vesper' | 'scylla' | 'char' | 'oren'
export type PartyRelic = 'ledger' | 'map' | 'ward' | 'manifest'
export type PartySkill = 'record' | 'survey' | 'watch'
export interface PartyProgress {
  active: CompanionId | null
  equipped: PartyRelic[]
  skills: Partial<Record<number, PartySkill>>
  used: number[]
}

export interface PartyEvidence {
  sceneChoices: Record<string, string>
  houseChoices?: Partial<Record<string, string>>
  waveIndex: number
  exploring: boolean
}

export const PARTY_RELICS: Record<PartyRelic, string> = {
  ledger: 'Courier ledger',
  map: 'Vesper’s route sketch',
  ward: 'Char’s stitched ward',
  manifest: 'Oren’s manifest',
}
export const PARTY_SKILLS: Record<
  PartySkill,
  { title: string; detail: string }
> = {
  record: {
    title: 'Record',
    detail:
      'Reveal one aimed card for one wildflower. Trusted Pip with the ledger or Oren with his manifest waives the cost.',
  },
  survey: {
    title: 'Survey',
    detail:
      'Reveal up to two adjacent cards for one lantern. Vesper with the route sketch waives the cost, or may shift a row instead.',
  },
  watch: {
    title: 'Watch',
    detail:
      'Free single-card clue when the next enemy strike is imminent. Brass Knight with the ward can act one beat earlier or raise Guard before the strike.',
  },
}

export function availableParty(evidence: PartyEvidence) {
  const c = evidence.sceneChoices
  const h = evidence.houseChoices ?? {}
  const companions: {
    id: CompanionId
    name: string
    trust: number
    debt: number
  }[] = []
  const relics: PartyRelic[] = []
  if (c['3,5'] === 'light' || c['3,5'] === 'listen') {
    companions.push({
      id: 'pip',
      name: 'Pip',
      trust: c['3,5'] === 'light' ? 2 : 1,
      debt: c['6,4'] === 'read' ? 1 : 0,
    })
    if (c['6,4'] === 'carry') relics.push('ledger')
  }
  if (c['5,4'] === 'truth' || c['5,4'] === 'errand')
    companions.push({
      id: 'knight',
      name: 'Brass Knight',
      trust: c['5,4'] === 'truth' ? 2 : 1,
      debt: c['5,4'] === 'errand' && c['6,4'] !== 'carry' ? 1 : 0,
    })
  if (c['3,2'] === 'ask' || c['3,2'] === 'offer') {
    companions.push({
      id: 'vesper',
      name: 'Vesper',
      trust: c['3,2'] === 'offer' ? 2 : 1,
      debt: c['3,2'] === 'ask' ? 1 : 0,
    })
    relics.push('map')
  }
  if (c['4,4'] === 'escort' || c['4,4'] === 'question') {
    companions.push({
      id: 'scylla',
      name: 'Scylla',
      trust: h['HD-10'] === 'manifest' ? 2 : 1,
      debt: 0,
    })
    companions.push({
      id: 'char',
      name: 'Char',
      trust: h['HD-11'] ? 2 : 1,
      debt: 0,
    })
    if (h['HD-11'] === 'respect') relics.push('ward')
  }
  if (c['4,3'] === 'plan' || c['4,3'] === 'load') {
    companions.push({
      id: 'oren',
      name: 'Oren',
      trust: c['4,3'] === 'load' ? 2 : 1,
      debt: 0,
    })
    relics.push('manifest')
  }
  return { companions, relics }
}

export function newParty(): PartyProgress {
  return { active: null, equipped: [], skills: {}, used: [] }
}

export function restoreParty(
  raw: unknown,
  evidence: PartyEvidence,
): PartyProgress {
  if (!raw || typeof raw !== 'object') return newParty()
  const p = raw as Partial<PartyProgress>
  const offers = availableParty(evidence)
  const active = offers.companions.some((c) => c.id === p.active)
    ? p.active!
    : null
  const equipped = Array.isArray(p.equipped)
    ? [...new Set(p.equipped.filter((r) => offers.relics.includes(r)))].slice(
        0,
        2,
      )
    : []
  const skills: PartyProgress['skills'] = {}
  for (let floor = 0; floor <= evidence.waveIndex && floor < 4; floor++) {
    if (floor === evidence.waveIndex && !evidence.exploring) break
    const skill = p.skills?.[floor]
    if (skill === 'record' || skill === 'survey' || skill === 'watch')
      skills[floor] = skill
  }
  const used = Array.isArray(p.used)
    ? [
        ...new Set(
          p.used.filter((floor) => Number.isInteger(floor) && !!skills[floor]),
        ),
      ].sort((a, b) => a - b)
    : []
  return { active, equipped, skills, used }
}

export function choosePartySkill(
  p: PartyProgress,
  evidence: PartyEvidence,
  skill: PartySkill,
): PartyProgress {
  const floor = evidence.waveIndex
  if (
    !evidence.exploring ||
    floor < 0 ||
    floor > 3 ||
    p.skills[floor] ||
    !Object.hasOwn(PARTY_SKILLS, skill)
  )
    return p
  return { ...p, skills: { ...p.skills, [floor]: skill } }
}

export function togglePartyRelic(
  p: PartyProgress,
  evidence: PartyEvidence,
  relic: PartyRelic,
): PartyProgress {
  if (!availableParty(evidence).relics.includes(relic)) return p
  if (p.equipped.includes(relic))
    return { ...p, equipped: p.equipped.filter((r) => r !== relic) }
  if (p.equipped.length >= 2) return p
  return { ...p, equipped: [...p.equipped, relic] }
}

export function partyAidPlan(
  p: PartyProgress,
  evidence: PartyEvidence,
  fight: {
    cols: number
    cards: readonly { pair: number | null; matched: boolean }[]
    enemy: { beatsLeft: number }
    outcome: string
  },
  index: number,
  funds: { lanterns: number; wildflowers: number },
): { cells: number[]; lanterns: number; wildflowers: number } | null {
  const floor = evidence.waveIndex
  const skill = p.skills[floor]
  const ally = availableParty(evidence).companions.find(
    (c) => c.id === p.active,
  )
  const valid = (i: number) =>
    Number.isInteger(i) &&
    i >= 0 &&
    i < fight.cards.length &&
    !fight.cards[i]?.matched &&
    fight.cards[i]?.pair !== null
  if (
    !ally ||
    !skill ||
    p.used.includes(floor) ||
    fight.outcome !== 'fighting' ||
    !valid(index)
  )
    return null
  let lanterns = 0
  let wildflowers = 0
  const cells = [index]
  if (skill === 'record') {
    wildflowers =
      (ally.id === 'pip' &&
        ally.trust >= 2 &&
        ally.debt === 0 &&
        p.equipped.includes('ledger')) ||
      (ally.id === 'oren' && ally.trust >= 2 && p.equipped.includes('manifest'))
        ? 0
        : 1
  } else if (skill === 'survey') {
    lanterns = ally.id === 'vesper' && p.equipped.includes('map') ? 0 : 1
    const below = index + fight.cols
    const above = index - fight.cols
    if (valid(below)) cells.push(below)
    else if (valid(above)) cells.push(above)
  } else {
    const threshold =
      ally.id === 'knight' && p.equipped.includes('ward') ? 2 : 1
    if (fight.enemy.beatsLeft > threshold) return null
  }
  return funds.lanterns >= lanterns && funds.wildflowers >= wildflowers
    ? { cells, lanterns, wildflowers }
    : null
}

/** A separate, optional testimony route: the real letter and the
 * earned ledger must agree. No invented witness from a loadout alone. */
export function partyWitness(
  p: PartyProgress,
  evidence: PartyEvidence,
): boolean {
  const pip = availableParty(evidence).companions.find((c) => c.id === 'pip')
  return (
    p.active === 'pip' &&
    p.equipped.includes('ledger') &&
    evidence.sceneChoices['6,4'] === 'carry' &&
    !!pip &&
    pip.trust >= 2 &&
    pip.debt === 0
  )
}

export function partyMovePlan(
  p: PartyProgress,
  evidence: PartyEvidence,
  fight: CombatState,
  row: number,
): {
  action: Extract<CombatAction, { type: 'party-shift' | 'party-guard' }>
  label: string
  preview: string
} | null {
  const floor = evidence.waveIndex
  if (
    !evidence.exploring ||
    p.used.includes(floor) ||
    fight.outcome !== 'fighting' ||
    !fight.history ||
    fight.history.actions.some(
      (a) => a.type === 'party-shift' || a.type === 'party-guard',
    )
  )
    return null
  const ally = availableParty(evidence).companions.find(
    (c) => c.id === p.active,
  )
  if (!ally) return null
  if (
    ally.id === 'vesper' &&
    p.skills[floor] === 'survey' &&
    p.equipped.includes('map')
  ) {
    const cells = partyShiftCells(fight, row)
    if (cells.length < 2) return null
    return {
      action: { type: 'party-shift', row },
      label: 'Shift row ' + (row + 1),
      preview:
        cells
          .map((cell, i) => {
            const to = cells[(i + 1) % cells.length]!
            return (
              String.fromCharCode(65 + cell.col) +
              (row + 1) +
              ' to ' +
              String.fromCharCode(65 + to.col) +
              (row + 1)
            )
          })
          .join(', ') + '. Costs one beat and your wave aid.',
    }
  }
  if (
    ally.id === 'knight' &&
    p.skills[floor] === 'watch' &&
    p.equipped.includes('ward') &&
    ally.debt === 0 &&
    fight.enemy.beatsLeft === 1 &&
    fight.guard === 0
  ) {
    return {
      action: { type: 'party-guard' },
      label: 'Raise Guard',
      preview:
        'Block one damage from the imminent attack. Costs one beat and your wave aid.',
    }
  }
  return null
}
