export function studioUnrealSource(hash: string) {
  return /^#unreal-import=([a-f0-9]{64})$/.exec(hash)?.[1] ?? null
}
