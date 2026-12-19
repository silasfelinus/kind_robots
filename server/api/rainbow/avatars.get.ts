// Portraits a Rainbow agent can wear: the /images/avatars folder, the bot
// avatar folder and the Avatars art collection. Public and read-only.
import { defineEventHandler, getRequestURL, setHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { resolveExactFolderImages } from '@/server/utils/folderCollections'

const FOLDERS = ['avatars', 'bots/avatars'] as const
const MAX_AVATARS = 300

function nameFromUrl(url: string): string {
  const stem = (url.split('/').pop() || '').replace(/\.[a-z0-9]+$/i, '')
  return stem
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export default defineEventHandler(async (event) => {
  setHeader(
    event,
    'Cache-Control',
    'public, max-age=300, stale-while-revalidate=3600',
  )
  const origin = getRequestURL(event).origin
  const seen = new Set<string>()
  const avatars: { url: string; name: string; source: string }[] = []
  const add = (url: string, source: string, name?: string | null) => {
    if (!url || seen.has(url) || avatars.length >= MAX_AVATARS) return
    seen.add(url)
    avatars.push({ url, name: name?.trim() || nameFromUrl(url), source })
  }

  for (const folder of FOLDERS) {
    for (const url of await resolveExactFolderImages(folder, origin)) {
      add(url, folder)
    }
  }

  const collections = await prisma.artCollection
    .findMany({
      where: {
        isActive: true,
        isPublic: true,
        isMature: false,
        OR: [{ slug: 'avatars' }, { label: 'avatars' }, { label: 'Avatars' }],
      },
      select: {
        ArtImages: {
          where: { isPublic: true, isMature: false, isActive: true },
          orderBy: { id: 'asc' },
          take: MAX_AVATARS,
          select: { id: true, imagePath: true, fileName: true },
        },
      },
    })
    .catch(() => [])

  for (const collection of collections) {
    for (const image of collection.ArtImages) {
      const path = image.imagePath?.startsWith('/images/')
        ? image.imagePath
        : `/api/art/images/${image.id}/file`
      add(
        path,
        'collection',
        image.fileName ? nameFromUrl(image.fileName) : null,
      )
    }
  }

  return { success: true, avatars }
})
