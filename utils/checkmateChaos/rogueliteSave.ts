import { CATALOG_VERSION } from './cards'
import {
  RUN_VERSION,
  replaySoloRun,
  type SoloRun,
  type SoloRunCommand,
} from './roguelite'

export const SOLO_RUN_SAVE_KEY = 'kr-checkmate-chaos-run-v1'
export const SOLO_RUN_SAVE_LIMIT = 128 * 1024

// Local checkpoints are scoped to the signed-in account. The shared account
// envelope uses the canonical key (account identity comes from auth).
export function runDeviceKey(account: number) {
  if (!Number.isSafeInteger(account) || account <= 0 || account === 10)
    throw new Error('Sign in first')
  return SOLO_RUN_SAVE_KEY + ':' + account
}

export function encodeRunSave(run: SoloRun): string {
  const text = JSON.stringify({
    config: run.config,
    commands: run.commands,
  })
  if (text.length > SOLO_RUN_SAVE_LIMIT) throw new Error('Run save too large')
  return text
}

// Only reconstruct from seed and legal commands. Never restore a supplied
// board, hand, reward balance, CPU state or permanent inventory.
export function decodeRunSave(text: string): SoloRun {
  if (typeof text !== 'string' || text.length > SOLO_RUN_SAVE_LIMIT)
    throw new Error('Invalid run save size')
  const raw = JSON.parse(text)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Invalid run save')
  const config = raw.config
  if (
    !config ||
    (config.version !== 1 && config.version !== RUN_VERSION) ||
    config.catalogVersion !== CATALOG_VERSION ||
    typeof config.worldId !== 'string' ||
    !Number.isSafeInteger(config.seed) ||
    !Array.isArray(raw.commands) ||
    raw.commands.length > 400
  )
    throw new Error('Incompatible run save')
  const commands = raw.commands as SoloRunCommand[]
  return replaySoloRun(
    {
      version: config.version,
      catalogVersion: CATALOG_VERSION,
      worldId: config.worldId,
      seed: config.seed,
    },
    commands,
  )
}
