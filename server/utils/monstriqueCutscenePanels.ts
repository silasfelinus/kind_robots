/**
 * The mature-edition MONSTRIQUE cutscene panels, as ArtImage ids keyed by shot
 * id (utils/monstrique/cutscenes.ts). Server-only, like the mature splash: the
 * ids and their paths never ship in the client bundle or under public/, and
 * GET /api/monstrique/cutscene-panels returns them only to a verified adult
 * opt-in session. Delivered by round monstrique-cutscenes-mature-1 (conductor
 * art/CUTSCENES-MATURE-R1.yaml, isMature, private): Cold Open shot 2 "Bite Me"
 * and A Cold Kiss shots 1 and 2; and by round monstrique-ch4-hot-tub-mature-1
 * (conductor art/CH4-HOT-TUB-MATURE-R1.yaml, isMature, private): the Chapter
 * Four Losers' Lounge dip, tub-1. The general panels are static files under
 * public/monstress-convention/cutscenes/ (utils/monstrique/cutscenePanels.ts).
 */
export const MONSTRIQUE_MATURE_CUTSCENE_PANELS: Readonly<
  Record<string, number>
> = {
  'cold-open-2': 281146,
  'kiss-1': 281147,
  'kiss-2': 281148,
  'tub-1': 281774,
}
