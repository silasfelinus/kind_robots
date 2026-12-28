const origin = 'https://media.acrocatranch.com/images/generated/2026/12/'
const portraits: Readonly<Record<string, string>> = {
  'waiting-room': 'artimage-291489-fed4176d.webp',
  'probate-copier': 'artimage-291490-987521cd.webp',
  'exit-interview': 'artimage-291491-a9f2a05d.webp',
  'clean-desk': 'artimage-291492-3d955152.webp',
  'one-night-strike': 'artimage-291493-4835c7ef.webp',
  'next-manager': 'artimage-291494-5acda8b5.webp',
}

export function posthumousPortrait(slot: string): string | null {
  return Object.hasOwn(portraits, slot) ? origin + portraits[slot] : null
}
