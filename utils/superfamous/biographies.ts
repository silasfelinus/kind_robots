import { identityFor } from '../cometAcademy/identityArcs'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import biographies from './biographies.json'

type SfBiographyFace = 'hero' | 'villain'
interface SfBiographyProfile {
  realName?: string
  base: string
  rising: Record<SfBiographyFace, string>
  famous: Record<SfBiographyFace, string>
}

export const SF_BIOGRAPHIES: Partial<
  Record<SignaturePowerId, SfBiographyProfile>
> = biographies

export function sfBiography(
  identity: SignaturePowerId,
  form: 1 | 2 | 3,
  face: SfBiographyFace,
): string | null {
  const profile = SF_BIOGRAPHIES[identity]
  if (form === 1) return profile?.base ?? identityFor(identity).backstory
  return (form === 2 ? profile?.rising[face] : profile?.famous[face]) ?? null
}
