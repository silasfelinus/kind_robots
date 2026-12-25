import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import sharp from 'sharp'
import { readArtImageBytes } from '~/server/utils/artImageBytes'
import { arcadeExteriorPanelId } from '~/server/utils/arcadeExteriorArt'

const MAX_PANEL_BYTES = 4 * 1024 * 1024
const unavailable = () =>
  createError({ statusCode: 404, statusMessage: 'Cabinet panel unavailable' })

export default defineEventHandler(async (event) => {
  const id = arcadeExteriorPanelId(
    getRouterParam(event, 'slug'),
    getRouterParam(event, 'side'),
  )
  if (id === undefined) throw unavailable()
  const source = await readArtImageBytes(id, {
    approvedStill: true,
    maxBytes: MAX_PANEL_BYTES,
  })
  if (!source) throw unavailable()

  let panel: Buffer
  try {
    const bytes = Buffer.from(source.base64, 'base64')
    if (!bytes.length || bytes.length > MAX_PANEL_BYTES) throw unavailable()
    const image = sharp(bytes, { limitInputPixels: 4_000_000 })
    const meta = await image.metadata()
    if (
      !['png', 'jpeg', 'webp'].includes(meta.format ?? '') ||
      (meta.pages ?? 1) !== 1
    )
      throw unavailable()
    panel = await image
      .rotate()
      .resize({
        width: 768,
        height: 1344,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer()
  } catch {
    throw unavailable()
  }
  setHeader(event, 'Content-Type', 'image/webp')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  setHeader(event, 'Cache-Control', 'public, max-age=600')
  return panel
})
