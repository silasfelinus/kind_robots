// server/utils/serviceAddress.ts
//
// Why a service that is set up on this server did not answer
// (serendipity/t-069). It looks only at the address the server already holds,
// sends no key, reads no body, and says the reason in our own words. The
// address itself is never part of the answer.
export type AddressProblem =
  | 'malformed'
  | 'unknown_name'
  | 'refused'
  | 'timeout'
  | 'certificate'
  | 'wrong_service'

export function addressProblemOf(error: unknown): AddressProblem {
  const cause = (error as { cause?: { code?: unknown } } | null)?.cause
  const code = String(
    cause?.code ?? (error as { code?: unknown } | null)?.code ?? '',
  )
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return 'unknown_name'
  if (code === 'ECONNREFUSED') return 'refused'
  if (/CERT|SSL|TLS|SELF_SIGNED|UNABLE_TO/.test(code)) return 'certificate'
  return 'timeout'
}

export async function findAddressProblem(
  endpoint: string,
  request: typeof fetch = fetch,
): Promise<AddressProblem> {
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return 'malformed'
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    return 'malformed'
  try {
    const response = await request(url, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(4000),
    })
    await response.body?.cancel()
    return 'wrong_service'
  } catch (error) {
    return addressProblemOf(error)
  }
}

export function addressProblemLine(
  problem: AddressProblem,
  label: string,
  port: number,
): string {
  return {
    malformed: `The address saved for ${label} isn’t one I can use. It should look like http://192.168.1.10:${port}, with nothing after it.`,
    unknown_name: `The site’s server can’t find the name in ${label}’s address. Use the machine’s number address instead of its name.`,
    refused: `Nothing is listening at ${label}’s address. ${label} may be stopped, or the port is wrong. It is usually ${port}.`,
    timeout: `${label} is set up but didn’t answer in time. It may be off, or the site’s server can’t reach that address.`,
    certificate: `The site’s server doesn’t trust the certificate at ${label}’s address. Use its plain http:// address on the home network.`,
    wrong_service: `Something answers at ${label}’s address, but not the way ${label} does. Check the port, which is usually ${port}, and any base path.`,
  }[problem]
}
