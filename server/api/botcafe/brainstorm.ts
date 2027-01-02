// /server/api/botcafe/brainstorm/index.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import { errorHandler } from '../../utils/error'
import { manaGate } from '../../utils/manaGate'
import { estimateTextCostUsd } from '../../utils/manaCost'
import { safeFetch } from '../../utils/safeFetch'
import {
  attachPrematureCloseAbort,
  readJsonWithSizeCap,
  readUpstreamErrorDetail,
} from '../../utils/textProviderService'

type BrainstormExample = {
  title?: string
  pitch?: string
}

type BrainstormIdea = {
  title: string
  pitch: string
}

type BrainstormResponse = {
  ideas: BrainstormIdea[]
}

type BrainstormBody = {
  title?: string
  content?: string
  instructions?: string
  description?: string
  examples?: unknown
  model?: string
  n?: number
  temperature?: number
  maxOutputTokens?: number
  max_tokens?: number
  maxTokens?: number
  serverId?: number | null
  chatId?: number | string | null
}

const fallbackExamples: BrainstormExample[] = [
  { title: 'Haunted Fitness Tracker', pitch: 'Counts steps... to your grave.' },
  {
    title: 'Reverse Life Insurance',
    pitch: 'Pays out when you unexpectedly come back to life.',
  },
  {
    title: 'Misfortune Cookies',
    pitch: 'Crack one open to ruin your day with prophecies nobody requested.',
  },
]

function clampNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(Math.max(Math.round(parsed), min), max)
}

function normalizeExamples(value: unknown): BrainstormExample[] {
  if (!Array.isArray(value)) return fallbackExamples

  const examples = value
    .map((item) => {
      if (!item || typeof item !== 'object') return null

      const example = item as BrainstormExample
      const title = example.title?.trim()
      const pitch = example.pitch?.trim()

      if (!title && !pitch) return null

      return {
        title: title || 'Untitled example',
        pitch: pitch || '',
      }
    })
    .filter(Boolean) as BrainstormExample[]

  return examples.length ? examples : fallbackExamples
}

function normalizeIdeas(value: unknown): BrainstormIdea[] {
  if (!value || typeof value !== 'object') return []

  const record = value as { ideas?: unknown }

  if (!Array.isArray(record.ideas)) return []

  return record.ideas
    .map((item) => {
      if (!item || typeof item !== 'object') return null

      const idea = item as BrainstormIdea
      const title = idea.title?.trim()
      const pitch = idea.pitch?.trim()

      if (!title && !pitch) return null

      return {
        title: title || 'Untitled Idea',
        pitch: pitch || '',
      }
    })
    .filter(Boolean) as BrainstormIdea[]
}

function modelSupportsTemperature(model: string) {
  const normalized = model.toLowerCase()

  if (normalized.startsWith('gpt-5')) return false
  if (normalized.startsWith('o1')) return false
  if (normalized.startsWith('o3')) return false
  if (normalized.startsWith('o4')) return false

  return true
}

function extractOutputText(responseData: unknown) {
  if (!responseData || typeof responseData !== 'object') return ''

  const record = responseData as {
    output_text?: string
    output?: Array<{
      content?: Array<{
        text?: string
      }>
    }>
  }

  if (record.output_text) return record.output_text

  return (
    record.output
      ?.flatMap(
        (item) => item.content?.map((content) => content.text || '') || [],
      )
      .join('') || ''
  )
}

export default defineEventHandler(async (event) => {
  const abortController = new AbortController()
  const detachClose = attachPrematureCloseAbort(event, abortController)

  try {
    const body = await readBody<BrainstormBody>(event)
    const apiKey = process.env.OPENAI_API_KEY

    if (!apiKey) {
      throw createError({
        statusCode: 500,
        message: 'OPENAI_API_KEY is not configured.',
      })
    }

    const model = String(
      body.model || process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini',
    ).trim()

    const title = String(body.title || body.content || 'Creative Ideas').trim()
    const instructions = String(
      body.instructions || body.description || '',
    ).trim()

    const n = clampNumber(body.n, 10, 1, 10)
    const temperature = Number.isFinite(Number(body.temperature))
      ? Number(body.temperature)
      : 0.8

    const maxOutputTokens = clampNumber(
      body.maxOutputTokens ?? body.max_tokens ?? body.maxTokens,
      1200,
      300,
      4000,
    )

    const gate = await manaGate(event, {
      kind: 'text',
      estCostUsd: estimateTextCostUsd({
        model,
        maxTokens: maxOutputTokens,
      }),
      serverId: body.serverId ?? null,
    })

    const examples = normalizeExamples(body.examples)

    const requestBody: Record<string, unknown> = {
      model,
      input: [
        {
          role: 'system',
          content:
            'You generate concise Dream brainstorm ideas for Kind Robots. Return only structured data. Do not include introductions, explanations, markdown, numbering, or wrap-up text.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            task: `Generate exactly ${n} brainstorm ideas.`,
            topic: title,
            instructions:
              instructions ||
              'Create punchy, specific, useful Dream seeds with clear story pressure, emotional hooks, and weird specificity.',
            examples,
            output_rules: [
              'Each idea must have a short title.',
              'Each pitch must be one sentence.',
              'No intro text.',
              'No markdown.',
              'No numbering.',
            ],
          }),
        },
      ],
      max_output_tokens: maxOutputTokens,
      text: {
        format: {
          type: 'json_schema',
          name: 'brainstorm_ideas',
          strict: true,
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              ideas: {
                type: 'array',
                minItems: n,
                maxItems: n,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    title: {
                      type: 'string',
                      minLength: 1,
                    },
                    pitch: {
                      type: 'string',
                      minLength: 1,
                    },
                  },
                  required: ['title', 'pitch'],
                },
              },
            },
            required: ['ideas'],
          },
        },
      },
    }

    if (modelSupportsTemperature(model)) {
      requestBody.temperature = temperature
    }

    const response = await safeFetch(
      'https://api.openai.com/v1/responses',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
      },
      { connectTimeoutMs: 60_000, signal: abortController.signal },
    )

    if (!response.ok) {
      const details = await readUpstreamErrorDetail(response, {
        abortController,
      })

      throw createError({
        statusCode: response.status,
        message: `OpenAI request failed: ${details || response.statusText}`,
      })
    }

    const responseData = await readJsonWithSizeCap(response, undefined, {
      abortController,
    })
    const outputText = extractOutputText(responseData)

    if (!outputText) {
      throw createError({
        statusCode: 502,
        message: 'OpenAI returned an empty brainstorm response.',
      })
    }

    let parsed: BrainstormResponse
    try {
      parsed = JSON.parse(outputText) as BrainstormResponse
    } catch {
      throw createError({
        statusCode: 502,
        message: 'OpenAI returned malformed JSON for brainstorm ideas.',
      })
    }
    const ideas = normalizeIdeas(parsed)

    const { balance } = await gate.commit(
      body.chatId ? `chat:${body.chatId}` : `brainstorm:${Date.now()}`,
    )

    return {
      success: true,
      message: `Generated ${ideas.length} brainstorm idea(s).`,
      data: ideas,
      mana: {
        balance,
        charged: gate.cost,
        free: gate.free,
      },
    }
  } catch (error) {
    if (
      abortController.signal.aborted &&
      (event.node.res.destroyed || event.node.res.writableEnded)
    ) {
      return
    }

    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500

    return {
      success: false,
      message: message || 'Failed to generate brainstorm ideas.',
      data: [],
    }
  } finally {
    detachClose()
  }
})
