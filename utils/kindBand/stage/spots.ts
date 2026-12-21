import * as THREE from 'three'
import { HIT_Z, laneX } from './runway'

export const ARCH_TOP = 14.4
export const laneSpot = (lane: number) =>
  new THREE.Vector3(laneX(lane), 0.09, HIT_Z)
