export const DEBBIE_NATIVE_RIG = {
  src: '/api/art/meshes/built-in/debbie-v1.glb',
  label: 'Debbie Danger',
} as const

const DEBBIE_CLIPS = [
  ['Idle', 'Idle'],
  ['Walk', 'Walk'],
  ['Run', 'Run'],
  ['RunningJump', 'Running jump'],
  ['Slide', 'Slide'],
  ['Backflip', 'Backflip'],
  ['RopeClimb', 'Rope climb'],
  ['SwimForward', 'Swim'],
  ['TrapezeCatch', 'Trapeze catch'],
  ['CurtainCallBow', 'Curtain-call bow'],
] as const

/** Only controls backed by a clip actually present on the loaded rig. */
export function debbieNativeClips(clips: readonly string[]) {
  return DEBBIE_CLIPS.filter(([name]) => clips.includes(name)).map(
    ([name, label]) => ({ name, label }),
  )
}
