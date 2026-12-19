// Shared by the Tzaddik candidate create and import routes.
import prisma from '~/server/utils/prisma'
import { slugify } from '~/utils/slugify'

export function isWikipediaUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      /(^|\.)wikipedia\.org$/i.test(url.hostname)
    )
  } catch {
    return false
  }
}

export async function reserveUniqueCandidateSlug(
  base: string,
): Promise<string> {
  const seed = slugify(base) || 'candidate'
  let slug = seed.slice(0, 255)
  let suffix = 2

  while (
    await prisma.tzaddikCandidate.findUnique({
      where: { slug },
      select: { id: true },
    })
  ) {
    const suffixText = `-${suffix}`
    slug = `${seed.slice(0, 255 - suffixText.length)}${suffixText}`
    suffix += 1
  }

  return slug
}
