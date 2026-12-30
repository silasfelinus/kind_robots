import { getVideoPreset } from './videoPresets'

export const PRIVATE_VIDEO_PRESETS = [
  'wan-startup-webm',
  'wan-startup-webp',
] as const
export type PrivateVideoPreset = (typeof PRIVATE_VIDEO_PRESETS)[number]
export const DEFAULT_PRIVATE_VIDEO_PRESET: PrivateVideoPreset =
  'wan-startup-webm'

export function isPrivateVideoPreset(
  value: unknown,
): value is PrivateVideoPreset {
  return PRIVATE_VIDEO_PRESETS.some((preset) => preset === value)
}

export const PRIVATE_VIDEO_MAX_IMAGE_BYTES = 4 * 1024 * 1024

export type PrivateVideoRetryDraft = {
  jobId: number
  promptString: string
  presetId: PrivateVideoPreset
  isMature: boolean
  requiresReference: boolean
}

export function videoDraftIntent(text: string): string | null {
  const match =
    /^(?:serendipity\s*[:,]?\s*)?(?:create|generate|make)\s+(?:a\s+)?(?:video|clip)(?:\s*:\s*|\s+of\s+)(.+)$/is.exec(
      text.trim(),
    )
  const prompt = match?.[1]?.trim()
  return prompt && prompt.length <= 2000 ? prompt : null
}

export function validPrivateVideoReference(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (value === '' ||
      (value.length <= Math.ceil(PRIVATE_VIDEO_MAX_IMAGE_BYTES / 3) * 4 + 32 &&
        /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(
          value,
        ) &&
        ((value.length - value.indexOf(',') - 1) * 3) / 4 -
          (value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0) <=
          PRIVATE_VIDEO_MAX_IMAGE_BYTES))
  )
}

export function privateVideoInput(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid video request.')
  const input = value as Record<string, unknown>
  if (
    Object.keys(input).some(
      (key) =>
        ![
          'requestKey',
          'promptString',
          'presetId',
          'firstImageBase64',
          'isMature',
        ].includes(key),
    )
  )
    throw new Error('Unsupported private video setting.')
  const promptString =
    typeof input.promptString === 'string' ? input.promptString.trim() : ''
  if (!promptString || promptString.length > 2000)
    throw new Error('Enter a motion prompt of up to 2000 characters.')
  if (
    typeof input.requestKey !== 'string' ||
    !/^serendipity-video:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
      input.requestKey,
    )
  )
    throw new Error('Invalid video request key.')
  if (!isPrivateVideoPreset(input.presetId))
    throw new Error('Unsupported video preset.')
  if (typeof input.isMature !== 'boolean')
    throw new Error('Choose the content maturity.')
  const firstImageBase64 = input.firstImageBase64 ?? ''
  if (!validPrivateVideoReference(firstImageBase64))
    throw new Error('Reference must be a PNG, JPEG or WebP under 4 MB.')
  const preset = getVideoPreset(input.presetId)!
  return {
    requestKey: input.requestKey,
    engine: 'wan' as const,
    presetId: input.presetId,
    videoWanMode: 'ti2v' as const,
    promptString,
    negativePrompt: '',
    firstImageBase64,
    durationSeconds: preset.durationSeconds,
    fps: preset.fps,
    width: preset.width,
    height: preset.height,
    loop: preset.loop,
    outputFormat: preset.outputFormat,
    timeoutSeconds: preset.timeoutSeconds,
    projectSlug: 'video-generator',
    isPublic: false as const,
    isMature: input.isMature,
  }
}
