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

/** Authorization is sent only to the fixed same-origin admin route, never to the model loader. */
export async function requestDebbieNativeRig(
  token: string,
  request: typeof fetch = fetch,
) {
  if (!token) throw new Error('An administrator session is required')
  const response = await request(DEBBIE_NATIVE_RIG.src, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(25_000),
  })
  if (
    !response.ok ||
    !response.headers.get('content-type')?.startsWith('model/gltf-binary')
  )
    throw new Error('Approved Debbie game rig is unavailable')
  return await response.arrayBuffer()
}
