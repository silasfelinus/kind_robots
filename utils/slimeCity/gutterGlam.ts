export const GUTTER_SCENES = [
  '01-radioactive-gutter',
  '02-gene-riot-laboratory',
  '03-last-laugh-carnival',
  '04-jade-dragon-palace',
  '05-biological-menagerie',
  '06-bloodfairy-ballroom',
  '07-ironjaw-thunderdome',
  '08-meat-exchange',
  '09-drowned-kingdom',
  '10-anarkiss-uprising',
] as const

export type GutterScene = (typeof GUTTER_SCENES)[number]
export type GutterDevice = 'mobile' | 'tablet' | 'desktop'

export function chooseGutterScene(random = Math.random): GutterScene {
  const index = Math.floor(random() * GUTTER_SCENES.length)
  return GUTTER_SCENES[index] ?? GUTTER_SCENES[0]
}

export function gutterBackgroundUrl(
  scene: GutterScene,
  device: GutterDevice,
): string {
  return `/images/slime-city/slime-city-${scene}-${device}.webp`
}
