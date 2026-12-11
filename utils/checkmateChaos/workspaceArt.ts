import { CHAOS_ART_ROOT } from './artPaths'

export const CHAOS_PREVIEW_ROUTE = '/admin/checkmate-chaos'
export const CHAOS_WORKSPACE_ART = {
  icon: CHAOS_ART_ROOT + 'icon.webp',
  card: CHAOS_ART_ROOT + 'project-card.webp',
  hero: CHAOS_ART_ROOT + 'splash.webp',
} as const

export const CHAOS_WORKSPACE_DIMENSIONS = {
  icon: [256, 256],
  card: [512, 768],
  hero: [1280, 720],
} as const

export type ChaosWorkspaceVariant = keyof typeof CHAOS_WORKSPACE_ART

export function chaosWorkspaceVariant(path: string) {
  return (Object.keys(CHAOS_WORKSPACE_ART) as ChaosWorkspaceVariant[]).find(
    (variant) => CHAOS_WORKSPACE_ART[variant] === path,
  )
}

export function chaosWorkspaceSource(
  admin: boolean,
  route: string,
  variant: keyof typeof CHAOS_WORKSPACE_ART,
  sources: Readonly<Record<string, string>>,
): string {
  if (!admin || route !== CHAOS_PREVIEW_ROUTE) return ''
  return sources[CHAOS_WORKSPACE_ART[variant]] ?? ''
}
