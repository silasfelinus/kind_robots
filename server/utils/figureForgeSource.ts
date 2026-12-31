import { createHash } from 'node:crypto'
import {
  DEBBIE_APPROVED_ART_SHA256,
  FIGURE_ORIGINAL_ART_BYTES,
  FIGURE_ORIGINAL_ART_PREFIX,
  type FigureView,
} from '../../utils/figureForge'
import sharp from 'sharp'

/** Bound decoding and discard source metadata before sending the image to the relay. */
export async function normalizeFigureForgeSource(
  source: string,
  canvas?: { width: number; height: number },
): Promise<string> {
  const prefix = 'data:image/jpeg;base64,'
  if (!source.startsWith(prefix)) throw new Error('Invalid reference image')
  const bytes = Buffer.from(source.slice(prefix.length), 'base64')
  const input = sharp(bytes, {
    limitInputPixels: 1024 * 1024,
    failOn: 'warning',
  })
  const { format, width, height } = await input.metadata()
  if (format !== 'jpeg' || !width || !height || width > 1024 || height > 1024) {
    throw new Error('Invalid reference image')
  }
  const raster = canvas
    ? input.resize(canvas.width, canvas.height, {
        fit: 'contain',
        background: '#ddd',
      })
    : input
  const normalized = await raster.jpeg({ quality: 86 }).toBuffer()
  return `${prefix}${normalized.toString('base64')}`
}

const DEBBIE_VIEWS = {
  front: { left: 63, top: 34, width: 317, height: 451 },
  left: { left: 63, top: 34, width: 317, height: 451 },
  back: { left: 674, top: 35, width: 314, height: 450 },
  right: { left: 372, top: 35, width: 302, height: 450 },
} satisfies Record<
  FigureView,
  { left: number; top: number; width: number; height: number }
>

/** Approve exact bytes from reviewed original art, never a supplied label or file name. */
export async function vettedFictionalFigureSource(
  value: string,
  view: FigureView,
): Promise<string> {
  if (!value.startsWith(FIGURE_ORIGINAL_ART_PREFIX))
    throw new Error('Unapproved original art')
  const bytes = Buffer.from(
    value.slice(FIGURE_ORIGINAL_ART_PREFIX.length),
    'base64',
  )
  if (
    bytes.length > FIGURE_ORIGINAL_ART_BYTES ||
    createHash('sha256').update(bytes).digest('hex') !==
      DEBBIE_APPROVED_ART_SHA256
  )
    throw new Error('Unapproved original art')
  const raster = sharp(bytes, {
    limitInputPixels: 1536 * 1024,
    failOn: 'warning',
  })
  const { format, width, height } = await raster.metadata()
  if (format !== 'png' || width !== 1536 || height !== 1024)
    throw new Error('Invalid approved art')
  const jpeg = await raster
    .extract(DEBBIE_VIEWS[view])
    .resize(697, 1024, { fit: 'contain', background: '#dedbd5' })
    .jpeg({ quality: 86 })
    .toBuffer()
  return 'data:image/jpeg;base64,' + jpeg.toString('base64')
}
