import type { ClashRewardSetup } from './clashRewards'
import type { TeamId } from './prototypes'

interface HumanDeckSource {
  teams: readonly { id: TeamId; name: string }[]
  library: readonly { id: string; name: string; general: TeamId }[]
  duelDeck: (
    team: TeamId,
    format: 'alliance' | 'faction-classic',
    deckId?: string,
  ) => ClashRewardSetup | null
}

export interface HumanDeckChoice {
  id: string
  label: string
  team: TeamId
  setup: ClashRewardSetup
  starter: boolean
}

export function humanDeckChoices(lab: HumanDeckSource): HumanDeckChoice[] {
  const options: HumanDeckChoice[] = []
  for (const deck of lab.library) {
    const setup = lab.duelDeck(deck.general, 'alliance', deck.id)
    if (!setup) continue
    const crew = lab.teams.find((team) => team.id === deck.general)?.name
    options.push({
      id: 'saved:' + deck.id,
      label: crew ? deck.name + ' (' + crew + ')' : deck.name,
      team: deck.general,
      setup,
      starter: false,
    })
  }
  for (const team of lab.teams) {
    const setup = lab.duelDeck(team.id, 'faction-classic')
    if (setup)
      options.push({
        id: 'starter:' + team.id,
        label: team.name + ' starter',
        team: team.id,
        setup,
        starter: true,
      })
  }
  return options
}

export function resolveHumanDeck(
  choices: readonly HumanDeckChoice[],
  chosen: string,
  fallbackTeam: TeamId,
  libraryId?: string | null,
): HumanDeckChoice | null {
  return (
    choices.find((choice) => choice.id === chosen) ??
    choices.find(
      (choice) =>
        choice.id === 'saved:' + libraryId && choice.team === fallbackTeam,
    ) ??
    choices.find((choice) => choice.id === 'starter:' + fallbackTeam) ??
    choices[0] ??
    null
  )
}

export function newMatchDeckDraft(
  team: TeamId,
  seed: 'empty' | 'starter',
  starterCards: () => readonly string[],
) {
  return {
    general: team,
    ally: null,
    cards: seed === 'starter' ? [...starterCards()] : [],
  }
}
