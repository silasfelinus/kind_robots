import {
  detectCheckpointFamily,
  type CheckpointLike,
} from './artGeneratorPresets'
import { checkpointFamily, checkpointProfile } from './checkpointProfiles'

export type DailyDreamImageModelChoice =
  { engine: 'krea2' } | { engine: 'comfy'; checkpointId: number }

export function normalizeDailyDreamImageModel(
  raw: unknown,
): DailyDreamImageModelChoice {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Choose a supported image model.')
  const value = raw as Record<string, unknown>
  if (value.engine === 'krea2' && Object.keys(value).length === 1)
    return { engine: 'krea2' }
  if (
    value.engine === 'comfy' &&
    Object.keys(value).length === 2 &&
    typeof value.checkpointId === 'number' &&
    Number.isSafeInteger(value.checkpointId) &&
    value.checkpointId > 0 &&
    value.checkpointId <= 2147483647
  )
    return { engine: 'comfy', checkpointId: value.checkpointId }
  throw new Error('Choose a supported image model.')
}

export function dailyDreamNamedCheckpoint(row: CheckpointLike) {
  const path = row.localPath?.trim() ?? ''
  // The CheckpointLoaderSimple lane loads full SD checkpoints, not GGUF
  // UNets, FLUX, Krea, LoRA, VAE or video model files.
  if (
    !/^(sdxl|pony|illustrious|noobai|sd15|sd1\.5)\//i.test(path) ||
    !/\.(safetensors|ckpt)$/i.test(path) ||
    path.includes('\\') ||
    path.split('/').some((part) => !part || part === '..' || part === '.') ||
    Array.from(path).some((char) => {
      const code = char.charCodeAt(0)
      return code < 32 || code === 127
    })
  )
    return null
  const family = detectCheckpointFamily({ localPath: path })
  const profileFamily = checkpointFamily(path)
  if (profileFamily === 'distilled' && /^(sd15|sd1\.5)\//i.test(path))
    return null
  if (
    family !==
    (profileFamily === 'distilled' ? 'sdxl-distilled' : profileFamily)
  )
    return null
  return { checkpoint: path, family, profile: { ...checkpointProfile(path) } }
}

export function dailyDreamImageModelsEqual(
  left: DailyDreamImageModelChoice | null | undefined,
  right: DailyDreamImageModelChoice | null | undefined,
): boolean {
  if (!left || !right) return !left && !right
  if (left.engine !== right.engine) return false
  return (
    left.engine === 'krea2' ||
    (right.engine === 'comfy' && left.checkpointId === right.checkpointId)
  )
}
