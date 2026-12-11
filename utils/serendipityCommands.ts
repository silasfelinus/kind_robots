export const commandActions = [
  'agent-queue',
  'delegate',
  'butterflies-on',
  'butterflies-off',
  'animations-off',
] as const

export type CommandAction = (typeof commandActions)[number]
export type CommandMapping = {
  phrase: string
  action: CommandAction
  instruction: string | null
}

export const localCommandText: Partial<Record<CommandAction, string>> = {
  'butterflies-on': 'Serendipity: turn butterflies on',
  'butterflies-off': 'Serendipity: turn butterflies off',
  'animations-off': 'Serendipity: turn off all animations',
}

export function normalizeCommandPhrase(value: string): string {
  const phrase = value.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!/^[a-z0-9][a-z0-9 -]{0,99}$/.test(phrase))
    throw new Error(
      'Use a phrase of up to 100 letters, numbers, spaces or hyphens.',
    )
  return phrase
}

export function parseCommandMapping(raw: unknown): CommandMapping {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Invalid command mapping.')
  const body = raw as Record<string, unknown>
  if (
    Object.keys(body).some(
      (key) => !['phrase', 'action', 'instruction'].includes(key),
    ) ||
    typeof body.phrase !== 'string' ||
    !commandActions.includes(body.action as CommandAction)
  )
    throw new Error('Invalid command mapping.')
  const action = body.action as CommandAction
  const instruction =
    typeof body.instruction === 'string' ? body.instruction.trim() : ''
  if (
    action === 'delegate'
      ? !instruction || instruction.length > 1986
      : !!instruction
  )
    throw new Error(
      'Only delegation accepts a nonempty instruction, up to 1986 characters.',
    )
  if (body.instruction != null && typeof body.instruction !== 'string')
    throw new Error('Invalid instruction.')
  return {
    phrase: normalizeCommandPhrase(body.phrase),
    action,
    instruction: instruction || null,
  }
}

export function mappedPhrase(text: string): string | null {
  const intent = text.trim().replace(/^serendipity\s*[:,]?\s*/i, '')
  const match = intent.match(/^run\s+(.+)$/i)
  if (!match?.[1]) return null
  return normalizeCommandPhrase(match[1].replace(/[?.!]$/, ''))
}
