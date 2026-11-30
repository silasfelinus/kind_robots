/**
 * MONSTRIQUE painted cutscene panels (conductor monstress-convention/t-021).
 *
 * Each shot in utils/monstrique/cutscenes.ts can show a painted 1344x768
 * panel in the cutscene player instead of its vector stage. General-edition
 * panels are static files under public/monstress-convention/cutscenes/,
 * delivered by round monstrique-cutscenes-general-1 (conductor
 * art/CUTSCENES-GENERAL-R1.yaml, ArtImages 281137-281145) and, for Chapter
 * Two's coast-road drive, round monstrique-leads-blink-beach-1 (conductor
 * art/LEADS-BLINK-AND-BEACH-R1.yaml, ArtImage 281514) and, for Chapter Six's
 * crypt confrontation (played only once the Countess is unmasked), round
 * CH56-RERENDER-R1 (ArtImage 282289, which replaced CH6-LAST-CALL-AGAIN-R1's
 * 282027 to put Norb's magnifying lens over his right eye).
 *
 * Mature-edition panels are never static files and never named here: their
 * ArtImage ids live server-side in server/utils/monstriqueCutscenePanels.ts
 * and GET /api/monstrique/cutscene-panels returns their paths only to a
 * verified adult opt-in session. Chapter Four's hot-tub dip (shot tub-1 of the
 * mature-only Losers' Lounge, round CH4-HOT-TUB-MATURE-R1) is one of them and
 * has no general counterpart at all. This module knows only WHICH shots have a
 * mature painting, so the mature edition can wait for it; the general edition
 * never reads the mature map at all. Mature Cold Open shots 1, 3 and 4 differ
 * from the general ones only in caption, so they reuse the general paintings.
 *
 * A shot with no panel keeps the vector stage; every general shot has one now.
 */
import type { MonstriqueAudience } from '../monstressConvention/edition'

const ROOT = '/monstress-convention/cutscenes/'

/** Shot id -> general panel URL. Every path is a file under public/. */
export const GENERAL_CUTSCENE_PANELS: Readonly<Record<string, string>> = {
  'cold-open-1': ROOT + 'cold-open/cold-open-1.webp',
  'cold-open-2': ROOT + 'cold-open/cold-open-2.webp',
  'cold-open-3': ROOT + 'cold-open/cold-open-3.webp',
  'cold-open-4': ROOT + 'cold-open/cold-open-4.webp',
  'client-1': ROOT + 'the-client/client-1.webp',
  'client-2': ROOT + 'the-client/client-2.webp',
  'elbow-1': ROOT + 'elbow-deep/elbow-1.webp',
  'elbow-2': ROOT + 'elbow-deep/elbow-2.webp',
  'car-1': ROOT + 'get-the-car/car-1.webp',
  'beach-1': ROOT + 'beach-hex-drive/beach-1.webp',
  'confrontation-1': ROOT + 'last-call-again/confrontation-1.webp',
}

/** Shots whose mature edition has its own painting, served by the gated route. */
export const MATURE_PANEL_SHOTS: readonly string[] = [
  'cold-open-2',
  'kiss-1',
  'kiss-2',
  'tub-1',
]

/**
 * The panel a shot shows for an audience. The general edition gets only the
 * static general paintings; the mature edition gets its gated painting when
 * the server returned one, else the general painting of the same shot (the
 * mature-only kiss shots have none, so they keep the vector stage).
 */
export function cutscenePanel(
  shotId: string,
  audience: MonstriqueAudience,
  maturePanels: Readonly<Record<string, string>> | null | undefined,
): string | null {
  if (audience === 'mature') {
    const gated = maturePanels?.[shotId]
    if (gated && MATURE_PANEL_SHOTS.includes(shotId)) return gated
  }
  return GENERAL_CUTSCENE_PANELS[shotId] ?? null
}

/** Shot id -> panel URL for every shot of a cutscene that has one. */
export function cutscenePanels(
  shotIds: readonly string[],
  audience: MonstriqueAudience,
  maturePanels: Readonly<Record<string, string>> | null | undefined,
): Record<string, string> {
  const panels: Record<string, string> = {}
  for (const id of shotIds) {
    const panel = cutscenePanel(id, audience, maturePanels)
    if (panel) panels[id] = panel
  }
  return panels
}
