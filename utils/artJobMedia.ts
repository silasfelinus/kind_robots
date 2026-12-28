// /utils/artJobMedia.ts
//
// What kind of media an ArtJob produces, and whether a relay can run it.
// Pure and DB-free, shared by the claim route, the completion route and
// save-generated (music-video/t-020).
//
// Audio jobs ride the normal COMFY ArtJob path with payload.media = 'audio'.
// A relay that does not advertise supportsAudio must never claim one: an
// audio-unaware relay finds the .mp3 among Comfy's outputs, treats it as an
// image, and save-generated would store the song as a png.

import { isQwenSpeechPayload, qwenSpeechClaimable } from './qwenSpeechArtJob'
import { isColourMesh3dRequest, isMesh3dRequest } from './mesh3dArtJob'

export type ArtJobRelayCapabilities = {
  supportsInputImages: boolean
  supportsAudio: boolean
  mesh3dRevision?: number
  supportsMeshColour?: boolean
  qwenSpeechRevisions?: readonly string[]
  supportsVideoRestyle?: boolean
  supportsVideoRestyleGrabBag?: boolean
  supportsVideoRestyleFast?: boolean
  supportsVideoRestyleStrength?: boolean
}

function payloadObject(payload: unknown): Record<string, unknown> | null {
  if (typeof payload === 'string') {
    try {
      const parsed: unknown = JSON.parse(payload)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null
    } catch {
      return null
    }
  }
  return payload && typeof payload === 'object' && !Array.isArray(payload)
    ? (payload as Record<string, unknown>)
    : null
}

export function isVideoRestyleArtJobPayload(payload: unknown): boolean {
  return payloadObject(payload)?.media === 'video-restyle-vace'
}

/** Coat Dance Grab bag: one look per motion window, worker must honor it. */
export function isGrabBagRestyleArtJobPayload(payload: unknown): boolean {
  const body = payloadObject(payload)
  if (body?.media !== 'video-restyle-vace') return false
  const video = body.videoRestyle as Record<string, unknown> | undefined
  return Array.isArray(video?.styleSchedule) && video.styleSchedule.length > 0
}

/** Non-default source mixing requires an updated relay. */
export function isStrengthRestyleArtJobPayload(payload: unknown): boolean {
  const body = payloadObject(payload)
  if (body?.media !== 'video-restyle-vace') return false
  const video = body.videoRestyle as Record<string, unknown> | undefined
  return (
    typeof video?.overwriteStrength === 'number' &&
    video.overwriteStrength !== 100
  )
}

/** Coat Dance Fast draft: needs the CausVid LoRA on the relay's ComfyUI. */
export function isFastRestyleArtJobPayload(payload: unknown): boolean {
  const body = payloadObject(payload)
  if (body?.media !== 'video-restyle-vace') return false
  const video = body.videoRestyle as Record<string, unknown> | undefined
  return video?.renderSpeed === 'fast'
}

export function isAudioArtJobPayload(payload: unknown): boolean {
  const media = payloadObject(payload)?.media
  return typeof media === 'string' && media.trim().toLowerCase() === 'audio'
}

export function isMesh3dArtJobPayload(payload: unknown): boolean {
  const media = payloadObject(payload)?.media
  return typeof media === 'string' && media.trim().toLowerCase() === 'mesh-3d'
}

export function artJobClaimableBy(
  payload: unknown,
  capabilities: ArtJobRelayCapabilities,
): boolean {
  const body = payloadObject(payload)
  if (isMesh3dArtJobPayload(body))
    return (
      capabilities.mesh3dRevision === 1 &&
      capabilities.supportsInputImages === true &&
      isMesh3dRequest(body) &&
      (!isColourMesh3dRequest(body) || capabilities.supportsMeshColour === true)
    )
  if (isQwenSpeechPayload(body))
    return (
      capabilities.supportsAudio === true &&
      qwenSpeechClaimable(body, capabilities.qwenSpeechRevisions)
    )
  if (isVideoRestyleArtJobPayload(body))
    return (
      capabilities.supportsVideoRestyle === true &&
      (!isGrabBagRestyleArtJobPayload(body) ||
        capabilities.supportsVideoRestyleGrabBag === true) &&
      (!isFastRestyleArtJobPayload(body) ||
        capabilities.supportsVideoRestyleFast === true) &&
      (!isStrengthRestyleArtJobPayload(body) ||
        capabilities.supportsVideoRestyleStrength === true)
    )
  const needsInputImages =
    Array.isArray(body?.images) && (body?.images as unknown[]).length > 0
  if (needsInputImages && !capabilities.supportsInputImages) return false
  if (isAudioArtJobPayload(body) && !capabilities.supportsAudio) return false
  return true
}
