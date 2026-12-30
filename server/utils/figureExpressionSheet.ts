import { FIGURE_MAX_SOURCE_CHARS } from '../../utils/figureForge'
import {
  FIGURE_EXPRESSION_EXPRESSIONS,
  isFigureExpressionKey,
} from '../../utils/figureExpressionSheet'
import { normalizeFigureForgeSource } from './figureForgeSource'

export async function prepareFigureExpressionRequest(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const { requestKey, seed, sourceImageBase64 } = value as Record<
    string,
    unknown
  >
  if (
    Object.keys(value).length !== 3 ||
    !isFigureExpressionKey(requestKey) ||
    !/^figure-expression:[a-f0-9-]{36}$/.test(requestKey) ||
    typeof seed !== 'number' ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed >= 2 ** 31 ||
    typeof sourceImageBase64 !== 'string' ||
    sourceImageBase64.length > FIGURE_MAX_SOURCE_CHARS ||
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(sourceImageBase64)
  )
    return null

  const width = 960
  const height = 640
  let normalized: string
  try {
    normalized = await normalizeFigureForgeSource(sourceImageBase64, {
      width,
      height,
    })
  } catch {
    return null
  }

  const [neutral, smile, laugh, angry, sad, surprised] =
    FIGURE_EXPRESSION_EXPRESSIONS
  return {
    engine: 'krea2' as const,
    requestKey,
    seed,
    sourceImageBase64: normalized,
    denoise: 0.7,
    steps: 8,
    cfg: 1,
    width,
    height,
    projectSlug: 'holodeck',
    isMature: false,
    isPublic: false,
    promptString:
      'Draw one expression-sheet image from the supplied character reference, showing six equally sized front-facing head-and-shoulders portraits of the same fully clothed character. Use an exact grid of three columns and two rows, with no room between cells for captions. ' +
      'Hold identity, age appearance, hairstyle, face shape, outfit, camera angle, scale, neutral studio lighting and plain background constant. Only facial expression changes. ' +
      'Top row, left to right: ' +
      [neutral, smile, laugh].join(', ') +
      '. ' +
      'Bottom row, left to right: ' +
      [angry, sad, surprised].join(', ') +
      '. ' +
      'Fully clothed shoulders and chest in every portrait. Clean gutters and no text, watermarks, props, full-body views, or additional characters.',
  }
}
