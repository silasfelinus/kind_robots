const PAGE = 24
const MAX_BYTES = 16 * 1024 * 1024
const MAX_ID = 2147483647

type Runtime = { bytes: number; sha256: string; triangles: number }
type Candidate = {
  id: number
  title: string
  eligible: boolean
  runtime: Runtime | null
}
type Window = { id?: number; before?: number; take: number }

export class InvalidRuntimeMeshQuery extends Error {}

function positiveId(value: unknown, label: string) {
  if (
    typeof value !== 'string' ||
    !/^[1-9]\d{0,9}$/.test(value) ||
    Number(value) > MAX_ID
  )
    throw new InvalidRuntimeMeshQuery(`Invalid mesh ${label}.`)
  return Number(value)
}

export async function runtimeMeshCatalogPage<Row extends { id: number }>(
  query: Readonly<Record<string, unknown>>,
  authorize: () => Promise<unknown>,
  read: (window: Window) => Promise<readonly Row[]>,
  candidate: (row: Row) => Candidate | null,
) {
  await authorize()
  if (
    Object.keys(query).some((key) => key !== 'before' && key !== 'id') ||
    (query.before !== undefined && query.id !== undefined)
  )
    throw new InvalidRuntimeMeshQuery('Invalid mesh query.')
  const id =
    query.id === undefined ? undefined : positiveId(query.id, 'identifier')
  const before =
    query.before === undefined
      ? undefined
      : positiveId(query.before, 'catalogue position')
  const rows = await read({
    ...(id === undefined ? {} : { id }),
    ...(before === undefined ? {} : { before }),
    take: id === undefined ? PAGE + 1 : 1,
  })
  const page = rows.slice(0, PAGE)
  const data = page.flatMap((row) => {
    const item = candidate(row)
    if (
      !item?.eligible ||
      !item.runtime ||
      item.runtime.bytes > MAX_BYTES ||
      item.runtime.triangles > 10000
    )
      return []
    return [
      {
        id: item.id,
        title: item.title,
        runtime: {
          bytes: item.runtime.bytes,
          sha256: item.runtime.sha256,
          triangles: item.runtime.triangles,
        },
      },
    ]
  })
  return {
    data,
    next: id === undefined && rows.length > PAGE ? page.at(-1)!.id : null,
  }
}
