import {
  arrQueueFailure,
  combineArrPages,
  parseArrQueuePage,
  type ArrQueuePage,
  type ArrQueueSummary,
  type ArrService,
} from '../../utils/arrQueueSummary'

const MAX_PAGES = 4
const PAGE_SIZE = 50

export async function readArrQueue(
  service: ArrService,
  endpoint: string,
  token: string,
  request: typeof fetch = fetch,
): Promise<ArrQueueSummary> {
  if (!endpoint || !token) return arrQueueFailure(service, 'unconfigured')
  let url: URL
  try {
    url = new URL(endpoint)
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return arrQueueFailure(service, 'unconfigured')
    url.pathname = url.pathname.replace(/\/+$/, '') + '/api/v3/queue'
  } catch {
    return arrQueueFailure(service, 'unconfigured')
  }
  const pages: ArrQueuePage[] = []
  const signal = AbortSignal.timeout(8000)
  try {
    for (let page = 1; page <= MAX_PAGES; page++) {
      url.searchParams.set('page', String(page))
      url.searchParams.set('pageSize', String(PAGE_SIZE))
      const response = await request(url, {
        method: 'GET',
        redirect: 'error',
        signal,
        headers: { Accept: 'application/json', 'X-Api-Key': token },
      })
      if (response.status === 401 || response.status === 403)
        return arrQueueFailure(service, 'unauthorized')
      if (!response.ok) return arrQueueFailure(service, 'unavailable')
      const parsed = parseArrQueuePage(await response.json(), page)
      if (!parsed) return arrQueueFailure(service, 'unavailable')
      pages.push(parsed)
      if (
        page * parsed.pageSize >= parsed.totalRecords ||
        !parsed.records.length
      )
        break
    }
    return combineArrPages(service, pages, new Date().toISOString())
  } catch {
    return arrQueueFailure(service, 'unavailable')
  }
}
