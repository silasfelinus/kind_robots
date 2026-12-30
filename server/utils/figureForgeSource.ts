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
