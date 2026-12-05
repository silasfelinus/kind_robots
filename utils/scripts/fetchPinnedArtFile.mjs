// The authorized ArtImage route may redirect to the offloaded media file.
// Follow only same-origin /images/ paths. Never forward a bearer to a
// different host, follow a login redirect, or allow an unlimited chain.
export async function fetchPinnedArtFile(
  origin,
  image,
  token,
  request = fetch,
) {
  const base = new URL(origin)
  if (base.protocol !== 'https:' || base.username || base.password)
    throw new Error('Expected a trusted HTTPS media origin')
  if (!Number.isSafeInteger(image) || image <= 0 || !token)
    throw new Error('Expected a pinned image ID and credential')
  let url = new URL('/api/art/images/' + image + '/file', base)
  for (let hop = 0; hop <= 3; hop++) {
    const response = await request(url.href, {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'manual',
      signal: AbortSignal.timeout(60000),
    })
    if (![301, 302, 303, 307, 308].includes(response.status)) return response
    const location = response.headers.get('location')
    if (!location) throw new Error('Original image redirect omitted location')
    const next = new URL(location, url)
    if (
      next.origin !== base.origin ||
      next.username ||
      next.password ||
      !next.pathname.startsWith('/images/')
    )
      throw new Error('Original image redirected outside trusted media paths')
    url = next
  }
  throw new Error('Too many original image redirects')
}
