// /utils/scripts/lib/mandarinAudit.ts
// Shared by the Mandarin audit scripts: where the live catalog is read from,
// the read itself, and the fixture card their self-tests build on.
import type { MandarinCard, MandarinCatalogPayload } from '../../mandarin'

const baseUrlArg = process.argv.find((arg) => arg.startsWith('--base-url='))
export const baseUrl = baseUrlArg
  ? baseUrlArg.slice('--base-url='.length)
  : (process.env.MANDARIN_AUDIT_BASE_URL ?? 'https://kindrobots.org')

type CatalogResponse = {
  success: boolean
  message?: string
  data: MandarinCatalogPayload | null
}

export async function fetchLiveCatalog(): Promise<MandarinCatalogPayload> {
  const url = `${baseUrl.replace(/\/$/, '')}/api/mandarin`
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`GET ${url} -> HTTP ${response.status}`)
  }
  const body = (await response.json()) as CatalogResponse
  if (!body.success || !body.data) {
    throw new Error(
      `GET ${url} responded without a usable catalog: ${body.message ?? 'no message'}`,
    )
  }
  return body.data
}

export function fixtureCard(overrides: Partial<MandarinCard>): MandarinCard {
  return {
    key: 'fixture:x',
    simplified: 'x',
    pinyin: 'xiè',
    meaning: 'placeholder',
    meanings: ['placeholder'],
    kind: 'character',
    partsOfSpeech: [],
    classifiers: [],
    categories: [],
    components: [],
    historyStatus: 'pending',
    source: { label: 'fixture', version: 'fixture' },
    ...overrides,
  }
}
