const holodeckOrigin = 'https://holodeck.kindrobots.org'
const protocol = 'kindrobots:video-gen:v1'

export function acceptHolodeckFile(
  event: Pick<MessageEvent, 'origin' | 'source' | 'data'>,
  opener: Window,
  nonce: string,
  actor: number,
  maxBytes: number,
) {
  if (
    event.origin !== holodeckOrigin ||
    event.source !== opener ||
    event.data?.protocol !== protocol ||
    event.data.phase !== 'file' ||
    event.data.nonce !== nonce ||
    event.data.actor !== actor
  )
    return
  const media: unknown = event.data.media
  if (
    !(media instanceof File) ||
    media.size < 1 ||
    media.size > maxBytes ||
    !/^(?:image|video)\/[a-z0-9.-]+$/i.test(media.type)
  )
    return
  return media
}

export function offerHolodeckImport(
  actor: number,
  maxBytes: number,
  allowed: () => boolean,
  receive: (file: File) => boolean,
) {
  if (!Number.isSafeInteger(actor) || actor <= 0 || !allowed()) return
  const opener: Window | null = window.opener
  const nonce = location.hash.match(/^#holodeck=([0-9a-f-]{36})$/)?.[1]
  if (!opener || !nonce) return
  function close() {
    clearTimeout(timer)
    window.removeEventListener('message', got)
  }
  function got(event: MessageEvent) {
    if (!allowed()) {
      close()
      return
    }
    const file = acceptHolodeckFile(event, opener!, nonce!, actor, maxBytes)
    if (!file || !receive(file)) return
    close()
    opener!.postMessage(
      { protocol, nonce, actor, phase: 'accepted' },
      holodeckOrigin,
    )
    window.opener = null
  }
  const timer = window.setTimeout(close, 130_000)
  window.addEventListener('message', got)
  opener.postMessage({ protocol, nonce, actor, phase: 'ready' }, holodeckOrigin)
  return close
}
