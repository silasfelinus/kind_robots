import { Quaternion, Vector3, type Bone, type Object3D } from 'three'
import {
  placeLimb,
  rigBone,
  setWorldRotation,
  type Limb,
} from './animatorLimbs'

type Hand = { limb: Limb; pin: Vector3; rotation: Quaternion; bend: Vector3 }

const WRIST_HEIGHT = 0.044
const REACH = 0.985
const SPLIT = 38
const POINTED = 0.7
const xAxis = new Vector3(1, 0, 0)
const upsideDown = new Quaternion().setFromAxisAngle(xAxis, Math.PI)

const at = (bone: Bone) => bone.getWorldPosition(new Vector3())
const turned = (bone: Bone) => bone.getWorldQuaternion(new Quaternion())

function swing(bone: Bone, end: Bone, line: Vector3, amount: number) {
  const turn = new Quaternion().setFromUnitVectors(
    at(end).sub(at(bone)).normalize(),
    line,
  )
  setWorldRotation(
    bone,
    new Quaternion().slerp(turn, amount).multiply(turned(bone)),
  )
}

export function createHandstandLesson(model: Object3D) {
  const hips = rigBone(model, 'Hips')
  const shanks = ['Left', 'Right'].map((side) =>
    ['UpLeg', 'Leg', 'Foot'].map((part) => rigBone(model, side + part)),
  )
  const toes = ['LeftToeBase', 'RightToeBase'].map((name) =>
    rigBone(model, name),
  )
  const limbs = ['Left', 'Right'].map((side) =>
    ['Arm', 'ForeArm', 'Hand'].map((part) => rigBone(model, side + part)),
  )
  if (
    !hips ||
    [...shanks.flat(), ...toes, ...limbs.flat()].some((bone) => !bone)
  )
    return null

  const body = turned(hips)
  const legs = (shanks as Limb[]).map(([thigh, , ankle], index) => ({
    bone: thigh,
    ankle,
    toe: toes[index]!,
    side: index ? -1 : 1,
  }))
  const hands: Hand[] = (limbs as Limb[]).map((limb, index) => {
    const sign = index ? -1 : 1
    const [shoulder, elbow, wrist] = limb
    const forearm = at(wrist).sub(at(elbow)).normalize()
    return {
      limb,
      pin: new Vector3(at(shoulder).x + sign * 0.03, WRIST_HEIGHT, 0),
      rotation: new Quaternion()
        .setFromAxisAngle(new Vector3(0, 0, 1), (-sign * Math.PI) / 2)
        .multiply(
          new Quaternion().setFromUnitVectors(forearm, new Vector3(0, 0, 1)),
        )
        .multiply(turned(wrist)),
      bend: new Vector3(sign, 0, -0.3),
    }
  })
  const armLength = Math.min(
    ...hands.map(
      ({ limb: [shoulder, elbow, wrist] }) =>
        at(shoulder).distanceTo(at(elbow)) + at(elbow).distanceTo(at(wrist)),
    ),
  )
  const saved = [
    hips,
    ...legs.flatMap(({ bone, ankle }) => [bone, ankle]),
    ...hands.flatMap(({ limb }) => limb),
  ].map((bone) => ({
    bone,
    rotation: bone.quaternion.clone(),
    position: bone.position.clone(),
  }))

  function reset() {
    for (const { bone, rotation, position } of saved) {
      bone.quaternion.copy(rotation)
      bone.position.copy(position)
    }
    model.updateWorldMatrix(true, true)
  }

  function sample(phase: number) {
    if (!Number.isFinite(phase)) return null
    reset()
    const together = (1 - Math.cos(phase * 2 * Math.PI)) / 2
    setWorldRotation(hips!, upsideDown.clone().multiply(body))
    const shoulders = at(hands[0]!.limb[0]).add(at(hands[1]!.limb[0]))
    const shift = new Vector3(0, WRIST_HEIGHT + armLength * REACH, 0).sub(
      shoulders.multiplyScalar(0.5),
    )
    hips!.position.copy(hips!.parent!.worldToLocal(at(hips!).add(shift)))
    hips!.updateWorldMatrix(false, true)
    for (const { bone, ankle, toe, side } of legs) {
      const angle = (side * SPLIT * (1 - together) * Math.PI) / 180
      const line = new Vector3(0, Math.cos(angle), Math.sin(angle))
      swing(bone, ankle, line, 1)
      swing(ankle, toe, line, POINTED)
    }
    for (const { limb, pin, rotation, bend } of hands) {
      placeLimb(limb, pin, bend)
      setWorldRotation(limb[2], rotation)
    }
    return {
      anchorError: Math.max(
        ...hands.map(({ limb, pin }) => at(limb[2]).distanceTo(pin)),
      ),
      hipsHeight: at(hips!).y,
    }
  }

  return { sample, reset }
}
