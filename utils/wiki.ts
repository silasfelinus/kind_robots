// /utils/wiki.ts
//
// Shared shapes and pure helpers for the Kind Robots wiki. Guides are Markdown
// files in server/assets/wiki/<audience>/<slug>.md. They live outside
// content/ on purpose: every Nuxt Content collection is downloadable by anyone
// through its SQL dump, so admin guides there would leak. The server reads
// them, checks the audience, and returns parsed Markdown.

import type { MDCRoot } from '@nuxtjs/mdc'

export const WIKI_AUDIENCES = ['visitor', 'admin'] as const
export type WikiAudience = (typeof WIKI_AUDIENCES)[number]

export const WIKI_DEFAULT_ICON = 'kind-icon:book'
export const WIKI_DEFAULT_SECTION = 'Guides'

export type WikiPageMeta = {
  slug: string
  audience: WikiAudience
  title: string
  summary: string
  icon: string
  section: string
  order: number
}

export type WikiSection = {
  title: string
  pages: WikiPageMeta[]
}

export type WikiIndex = {
  audience: WikiAudience
  sections: WikiSection[]
}

export type WikiPage = WikiPageMeta & {
  body: MDCRoot
  previous: WikiPageMeta | null
  next: WikiPageMeta | null
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function isWikiAudience(value: unknown): value is WikiAudience {
  return (
    typeof value === 'string' &&
    (WIKI_AUDIENCES as readonly string[]).includes(value)
  )
}

export function normalizeWikiSlug(value: unknown): string {
  if (typeof value !== 'string') return ''
  const slug = value.trim().toLowerCase()
  return SLUG_PATTERN.test(slug) && slug.length <= 80 ? slug : ''
}

function text(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

export function wikiPageMeta(
  audience: WikiAudience,
  slug: string,
  data: Record<string, unknown>,
): WikiPageMeta {
  const order = Number(data.order)
  return {
    slug,
    audience,
    title: text(data.title, slug),
    summary: text(data.summary, ''),
    icon: text(data.icon, WIKI_DEFAULT_ICON),
    section: text(data.section, WIKI_DEFAULT_SECTION),
    order: Number.isFinite(order) ? order : 1000,
  }
}

export function sortWikiPages(pages: WikiPageMeta[]): WikiPageMeta[] {
  return [...pages].sort(
    (a, b) => a.order - b.order || a.title.localeCompare(b.title),
  )
}

export function groupWikiSections(pages: WikiPageMeta[]): WikiSection[] {
  const sections = new Map<string, WikiPageMeta[]>()
  for (const page of sortWikiPages(pages)) {
    const list = sections.get(page.section) ?? []
    list.push(page)
    sections.set(page.section, list)
  }
  return [...sections.entries()].map(([title, list]) => ({
    title,
    pages: list,
  }))
}

export function wikiNeighbors(
  pages: WikiPageMeta[],
  slug: string,
): { previous: WikiPageMeta | null; next: WikiPageMeta | null } {
  const ordered = sortWikiPages(pages)
  const index = ordered.findIndex((page) => page.slug === slug)
  if (index < 0) return { previous: null, next: null }
  return {
    previous: ordered[index - 1] ?? null,
    next: ordered[index + 1] ?? null,
  }
}

export function wikiSlugFromKey(key: string): string {
  const file = key.split(/[:/]/).pop() ?? ''
  return file.endsWith('.md') ? normalizeWikiSlug(file.slice(0, -3)) : ''
}
