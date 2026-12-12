// /server/utils/wikiPages.ts
//
// Reads wiki guides from server/assets/wiki/<audience>/<slug>.md (Nitro's
// `assets:server` storage, bundled into the production image) and parses
// their Markdown on the server so the browser only renders the result.
// Callers decide who may read which audience; admin routes must check
// requireAdminApiUser before calling these.

import { createError } from 'h3'
import { parseMarkdown } from '@nuxtjs/mdc/runtime'
import {
  groupWikiSections,
  normalizeWikiSlug,
  wikiNeighbors,
  wikiPageMeta,
  wikiSlugFromKey,
  type WikiAudience,
  type WikiIndex,
  type WikiPage,
  type WikiPageMeta,
} from '~/utils/wiki'

type ParsedGuide = Awaited<ReturnType<typeof parseMarkdown>>

function storage() {
  return useStorage('assets:server')
}

function asText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value instanceof Uint8Array) return new TextDecoder().decode(value)
  return ''
}

async function readGuide(
  audience: WikiAudience,
  slug: string,
): Promise<string> {
  return asText(await storage().getItemRaw(`wiki:${audience}:${slug}.md`))
}

async function guideSlugs(audience: WikiAudience): Promise<string[]> {
  const keys = await storage().getKeys(`wiki:${audience}`)
  return keys.map(wikiSlugFromKey).filter(Boolean)
}

async function parseGuide(source: string): Promise<ParsedGuide> {
  return parseMarkdown(source, { toc: false, highlight: false })
}

async function listMeta(audience: WikiAudience): Promise<WikiPageMeta[]> {
  const slugs = await guideSlugs(audience)
  const pages = await Promise.all(
    slugs.map(async (slug) => {
      const source = await readGuide(audience, slug)
      if (!source) return null
      const parsed = await parseGuide(source)
      return wikiPageMeta(audience, slug, parsed.data ?? {})
    }),
  )
  return pages.filter((page): page is WikiPageMeta => page !== null)
}

export async function loadWikiIndex(
  audience: WikiAudience,
): Promise<WikiIndex> {
  return { audience, sections: groupWikiSections(await listMeta(audience)) }
}

export async function loadWikiPage(
  audience: WikiAudience,
  rawSlug: unknown,
): Promise<WikiPage> {
  const slug = normalizeWikiSlug(rawSlug)
  const source = slug ? await readGuide(audience, slug) : ''
  if (!source) {
    throw createError({
      statusCode: 404,
      message: 'That guide does not exist.',
    })
  }
  const parsed = await parseGuide(source)
  const meta = wikiPageMeta(audience, slug, parsed.data ?? {})
  return {
    ...meta,
    body: parsed.body,
    ...wikiNeighbors(await listMeta(audience), slug),
  }
}
