import { createError, readBody, type H3Event } from 'h3'

export interface ParsedCharacterGenerateBody {
  character: Record<string, unknown>
  validFields: string[]
  instructions?: string
  characterId: number | null
}

export interface CharacterGenerateGate {
  cost: number
  free: boolean
  commit: (refId: string) => Promise<{ balance: number }>
}

export interface CharacterGenerateDeps {
  authAndTextGate: (
    event: H3Event,
    input: {
      model: string
      maxTokens: number
      provider: string
      source: { type: 'CHARACTER'; id: number } | null
    },
  ) => Promise<CharacterGenerateGate>
  errorHandler: (error: unknown) => {
    success: boolean
    message: string
    statusCode?: number
  }
  getApiKey: () => string | undefined
  fetchFn?: typeof fetch
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function parseCharacterGenerateBody(
  body: unknown,
): ParsedCharacterGenerateBody {
  if (!isPlainObject(body)) {
    throw createError({
      statusCode: 400,
      message: 'Invalid request body. Expected a JSON object.',
    })
  }

  const { character, fieldsToUpgrade, instructions } = body

  if (!isPlainObject(character) || !Array.isArray(fieldsToUpgrade)) {
    throw createError({
      statusCode: 400,
      message:
        'Invalid request. "character" and "fieldsToUpgrade" are required.',
    })
  }

  if (
    instructions !== undefined &&
    instructions !== null &&
    typeof instructions !== 'string'
  ) {
    throw createError({
      statusCode: 400,
      message: 'Invalid request. "instructions" must be a string.',
    })
  }

  const validFields: string[] = []
  const seen = new Set<string>()

  for (const field of fieldsToUpgrade) {
    if (typeof field !== 'string' || seen.has(field)) continue
    if (
      Object.prototype.hasOwnProperty.call(character, field) &&
      typeof character[field] === 'string'
    ) {
      seen.add(field)
      validFields.push(field)
    }
  }

  if (validFields.length === 0) {
    throw createError({
      statusCode: 400,
      message: 'No valid fields to upgrade in the request.',
    })
  }

  const characterId =
    typeof character.id === 'number' &&
    Number.isInteger(character.id) &&
    character.id > 0
      ? character.id
      : null

  return {
    character,
    validFields,
    instructions: typeof instructions === 'string' ? instructions : undefined,
    characterId,
  }
}

export function parseGeneratedCharacterJson(
  rawContent: string,
): Record<string, unknown> {
  const parsed: unknown = JSON.parse(rawContent)

  if (
    !isPlainObject(parsed) ||
    typeof parsed.name !== 'string' ||
    !parsed.name.trim()
  ) {
    throw new Error('Parsed character data is missing required fields.')
  }

  return parsed
}

export async function handleCharacterGenerateRequest(
  event: H3Event,
  deps: CharacterGenerateDeps,
) {
  try {
    const body = await readBody<unknown>(event)
    const { character, validFields, instructions, characterId } =
      parseCharacterGenerateBody(body)

    const gate = await deps.authAndTextGate(event, {
      model: 'gpt-4',
      maxTokens: 1000,
      provider: 'openai',
      source: characterId ? { type: 'CHARACTER', id: characterId } : null,
    })

    const apiKey = deps.getApiKey()
    if (!apiKey) {
      throw createError({
        statusCode: 500,
        message:
          'Server API key is missing. Please provide a valid OpenAI API key.',
      })
    }

    const promptIntro =
      instructions || 'Upgrade the given character fields creatively.'
    const promptCharacter = JSON.stringify(character, null, 2)
    const promptFields = validFields.join(', ')

    const content = `
      ${promptIntro}
      Character:
      ${promptCharacter}

      Fields to upgrade: ${promptFields}
    `

    const requestData = {
      model: 'gpt-4',
      messages: [{ role: 'user', content }],
      temperature: 0.7,
      max_tokens: 1000,
    }

    const fetchFn = deps.fetchFn ?? fetch
    const response = await fetchFn(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestData),
      },
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => null)
      throw createError({
        statusCode: response.status,
        message: `Error from OpenAI: ${response.statusText}. Details: ${JSON.stringify(
          errorData,
        )}`,
      })
    }

    const responseData = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }

    const rawContent = responseData.choices?.[0]?.message?.content?.trim()

    if (!rawContent) {
      throw createError({
        statusCode: 500,
        message: 'AI response is empty or malformed.',
      })
    }

    let updatedCharacter: Record<string, unknown>
    try {
      updatedCharacter = parseGeneratedCharacterJson(rawContent)
    } catch {
      throw createError({
        statusCode: 500,
        message: 'Failed to parse or validate character data from AI response.',
      })
    }

    const { balance } = await gate.commit(
      `character-generate:${characterId ?? 'draft'}:${Date.now()}`,
    )

    return {
      success: true,
      message: 'Character updated successfully.',
      data: updatedCharacter,
      mana: {
        balance,
        charged: gate.cost,
        free: gate.free,
      },
    }
  } catch (error) {
    const { message, statusCode } = deps.errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return {
      success: false,
      message: message || 'Failed to generate character updates.',
      data: null,
    }
  }
}
