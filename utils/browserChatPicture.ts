import { CHAT_PICTURE_MAX_BYTES } from './chatPicture'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
export const CHAT_PICTURE_FILE_ACCEPT = ACCEPTED.join(',')
const MAX_SOURCE_BYTES = 12 * 1024 * 1024

export async function prepareChatPicture(file: File) {
  if (!ACCEPTED.includes(file.type))
    throw new Error(
      'Choose a JPG, PNG or WebP picture. Other files are not supported yet.',
    )
  if (!file.size || file.size > MAX_SOURCE_BYTES)
    throw new Error('Choose a picture smaller than 12 MB.')
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('That picture could not be opened.')
  }
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Your browser could not prepare that picture.')
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.82, 0.66, 0.5]) {
      const preview = canvas.toDataURL('image/jpeg', quality)
      const prefix = 'data:image/jpeg;base64,'
      const jpeg = preview.slice(prefix.length)
      if (
        preview.startsWith(prefix) &&
        jpeg.length <= Math.floor(CHAT_PICTURE_MAX_BYTES / 3) * 4
      )
        return { preview, jpeg }
    }
    throw new Error('That picture is too large to send.')
  } finally {
    bitmap.close()
  }
}
