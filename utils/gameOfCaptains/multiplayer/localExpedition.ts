import {
  createMatch,
  replayMatch,
  type MatchConfig,
  type MatchRecord,
} from '../../multiplayer/match'
import { expeditionRulesFor } from './expeditionMatch'
import type { ExpeditionCommand, ExpeditionState } from './expeditionRules'

export type LocalExpedition = MatchRecord<ExpeditionState, ExpeditionCommand>
export type LocalExpeditionMode = 'cpu' | 'hotseat'

export function newLocalExpedition(
  id: string,
  seed: number,
  mode: LocalExpeditionMode,
  count: number,
  version?: Pick<MatchConfig, 'rulesVersion' | 'contentVersion'>,
): LocalExpedition {
  if (!Number.isInteger(count) || count < 2 || count > 4)
    throw new Error('Choose two to four couches.')
  const rules = expeditionRulesFor(version)
  const config: MatchConfig = {
    id,
    seed,
    game: rules.game,
    rulesVersion: rules.rulesVersion,
    contentVersion: rules.contentVersion,
    seats: Array.from({ length: count }, (_, index) =>
      index === 0 || mode === 'hotseat'
        ? { id: 'couch-' + (index + 1), kind: 'human', userId: index + 1 }
        : { id: 'couch-' + (index + 1), kind: 'cpu' },
    ),
  }
  return createMatch(config, rules)
}

export function serializeLocalExpedition(record: LocalExpedition): string {
  return JSON.stringify({
    version: 1,
    config: record.config,
    events: record.events,
  })
}

export function restoreLocalExpedition(source: string): LocalExpedition {
  if (source.length > 100_000) throw new Error('Expedition save too large.')
  const data = JSON.parse(source) as {
    version?: number
    config?: MatchConfig
    events?: LocalExpedition['events']
  }
  if (
    data?.version !== 1 ||
    !data.config ||
    !Array.isArray(data.config.seats) ||
    !Array.isArray(data.events) ||
    data.events.length > 52
  )
    throw new Error('Invalid expedition save.')
  const expected = newLocalExpedition(
    data.config.id,
    data.config.seed,
    data.config.seats.every((seat) => seat.kind === 'human')
      ? 'hotseat'
      : 'cpu',
    data.config.seats.length,
    data.config,
  )
  if (
    data.config.game !== expected.config.game ||
    data.config.rulesVersion !== expected.config.rulesVersion ||
    data.config.contentVersion !== expected.config.contentVersion ||
    JSON.stringify(data.config.seats) !== JSON.stringify(expected.config.seats)
  )
    throw new Error('Incompatible expedition save.')
  return replayMatch(
    expected.config,
    expeditionRulesFor(expected.config),
    data.events,
  )
}
