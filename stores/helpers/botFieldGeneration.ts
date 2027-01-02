export const BOT_TEXT_GENERATION_FIELDS = [
  'name',
  'subtitle',
  'description',
  'tagline',
  'personality',
  'prompt',
  'botIntro',
  'userIntro',
  'sampleResponse',
] as const

export type BotTextGenerationField = (typeof BOT_TEXT_GENERATION_FIELDS)[number]

const ALLOWED_BOT_TEXT_FIELDS = new Set<string>(BOT_TEXT_GENERATION_FIELDS)
const CONTEXT_EXTRA_FIELDS = ['BotType', 'theme'] as const

const BOT_FIELD_MAX_LENGTH: Record<BotTextGenerationField, number> = {
  name: 256,
  subtitle: 764,
  description: 764,
  tagline: 764,
  personality: 764,
  prompt: 764,
  botIntro: 3000,
  userIntro: 764,
  sampleResponse: 764,
}

export function normalizeBotGenerationFields(
  fields: readonly string[],
): BotTextGenerationField[] {
  const unique: BotTextGenerationField[] = []
  const seen = new Set<string>()

  for (const field of fields) {
    if (!ALLOWED_BOT_TEXT_FIELDS.has(field) || seen.has(field)) continue
    seen.add(field)
    unique.push(field as BotTextGenerationField)
  }

  return unique
}

export function buildBotFieldGenerationPrompt(
  bot: Record<string, unknown>,
  fieldsToUpgrade: readonly BotTextGenerationField[],
): { system: string; prompt: string } {
  const context: Record<string, string> = {}

  for (const key of [...BOT_TEXT_GENERATION_FIELDS, ...CONTEXT_EXTRA_FIELDS]) {
    const value = bot[key]
    if (typeof value === 'string' && value.trim()) {
      context[key] = value.trim()
    }
  }

  const system = [
    'You upgrade profile fields for a Kind Robots AI bot.',
    'Reply with one JSON object and nothing else, containing only the requested field keys with concise string values.',
    'Keep the voice coherent with any existing fields.',
    'If userIntro is requested, return 2 or 3 suggested opening prompts separated by "|".',
  ].join(' ')

  const prompt = [
    'Current bot fields:',
    JSON.stringify(context, null, 2),
    '',
    `Fields to upgrade: ${fieldsToUpgrade.join(', ')}`,
  ].join('\n')

  return { system, prompt }
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim()
  if (!trimmed) return null

  const candidates = [trimmed]
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  if (start >= 0 && end > start) {
    candidates.push(trimmed.slice(start, end + 1))
  }

  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(candidate)
      if (
        parsed !== null &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed)
      ) {
        return parsed as Record<string, unknown>
      }
    } catch {
      continue
    }
  }

  return null
}

export function parseBotFieldGenerationResponse(
  rawText: string,
  fieldsToUpgrade: readonly BotTextGenerationField[],
): Partial<Record<BotTextGenerationField, string>> {
  const parsed = extractJsonObject(rawText)
  if (!parsed) return {}

  const updates: Partial<Record<BotTextGenerationField, string>> = {}

  for (const field of fieldsToUpgrade) {
    if (!ALLOWED_BOT_TEXT_FIELDS.has(field)) continue
    if (!Object.prototype.hasOwnProperty.call(parsed, field)) continue
    const value = parsed[field]
    if (typeof value !== 'string') continue
    const cleaned = value.trim().slice(0, BOT_FIELD_MAX_LENGTH[field])
    if (cleaned) {
      updates[field] = cleaned
    }
  }

  return updates
}
