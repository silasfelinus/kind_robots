// The soloist: a brass-and-ivory robot who has given their whole life to one
// instrument and expects you to have done the same. Strikes when the player
// strikes, wilts when they miss, and spreads the cape when Grandeur comes.
import * as THREE from 'three'
import type { HeroInstrumentId } from '../hero/instruments'
import { Sculptor, cowbellGeometry, triangleGeometry, tube } from './kit'
import type { Kit } from './kit'
import { decorations, KNEE, kneeUp, openHand, spoonPair, toque } from './spoons'

const damp = (from: number, to: number, rate: number, delta: number) =>
  from + (to - from) * (1 - Math.exp(-rate * delta))

type Arm = {
  shoulder: THREE.Group
  elbow: THREE.Group
  wrist: THREE.Group
  fist: THREE.Group
}

/** Shoulder to elbow, and elbow to wrist. */
const UPPER = 0.64
const LOWER = 0.7
const DOWN = new THREE.Vector3(0, -1, 0)
const UP = new THREE.Vector3(0, 1, 0)
const TORSO_Y = 1.3

// Where the spoons go, in the torso's own space: between bounces, down on the
// knee, up into the palm, and along the fingers.
const RESTING = new THREE.Vector3(KNEE[0] + 0.09, 0.62, 0.8)
const ON_KNEE = new THREE.Vector3(
  KNEE[0] + 0.03,
  KNEE[1] - TORSO_Y + 0.23,
  KNEE[2] + 0.03,
)
const PALM = new THREE.Vector3(-0.1, 1.02, 0.7)
const ON_PALM = new THREE.Vector3(PALM.x - 0.1, PALM.y - 0.12, PALM.z + 0.08)
const ON_FINGERS = new THREE.Vector3(PALM.x - 0.24, PALM.y - 0.1, PALM.z + 0.26)
/** From the grip to the bowls. */
const SPOON_REACH = 0.8

export class Performer {
  readonly group = new THREE.Group()
  private readonly torso = new THREE.Group()
  private readonly head = new THREE.Group()
  private readonly brows: THREE.Mesh[] = []
  private readonly eyes: THREE.MeshBasicMaterial
  private readonly left: Arm
  private readonly right: Arm
  private readonly outfits = new Map<HeroInstrumentId, THREE.Object3D[]>()
  private readonly held = new Map<HeroInstrumentId, THREE.Object3D>()
  private readonly cape: THREE.Mesh
  private readonly capeRest: Float32Array
  private strikeAge = 9
  private strikeLane = 1
  private slump = 0
  private glory = 0
  private ring = 0
  private readonly owned: THREE.Material[] = []
  private readonly standing: THREE.Group
  private readonly beater: THREE.Group
  private readonly palm: THREE.Group
  private instrument: HeroInstrumentId = 'triangle'
  private raking = 0
  private readonly bowls = RESTING.clone()
  private readonly work = {
    to: new THREE.Vector3(),
    grip: new THREE.Vector3(),
    bend: new THREE.Vector3(),
    along: new THREE.Vector3(),
    elbow: new THREE.Vector3(),
    turn: new THREE.Quaternion(),
    undo: new THREE.Quaternion(),
    whole: new THREE.Quaternion(),
    aim: new THREE.Vector3(),
    euler: new THREE.Euler(),
  }

  constructor(kit: Kit) {
    const { materials } = kit
    // ---- legs and shoes, planted wide
    const legs = new Sculptor()
    for (const side of [-1, 1]) {
      legs.add('lacquer', new THREE.CylinderGeometry(0.2, 0.15, 1.25, 16), {
        at: [side * 0.3, 0.72, 0],
        turn: [0, 0, side * 0.1],
      })
      legs.add('gold', new THREE.CylinderGeometry(0.17, 0.2, 0.1, 16), {
        at: [side * 0.36, 0.17, 0],
      })
      legs.add('lacquer', new THREE.SphereGeometry(0.21, 18, 12), {
        at: [side * 0.38, 0.09, 0.12],
        scale: [0.85, 0.55, 1.6],
      })
      legs.add('gold', new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), {
        at: [side * 0.47, 0.74, 0.02],
        turn: [0, 0, side * 0.1],
      })
    }
    this.standing = legs.cast(kit, { shadow: true })
    this.group.add(this.standing)

    // ---- torso: a tailcoat with a shirt front and far too many buttons
    const coat = new Sculptor()
    const profile = [
      [0.3, 0],
      [0.42, 0.08],
      [0.46, 0.3],
      [0.44, 0.55],
      [0.55, 0.9],
      [0.62, 1.15],
      [0.5, 1.36],
      [0.22, 1.46],
      [0.16, 1.52],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    coat.add('lacquer', new THREE.LatheGeometry(profile, 36), {
      scale: [1, 1, 0.74],
    })
    const front = new THREE.Shape()
    front.moveTo(-0.3, 1.36)
    front.quadraticCurveTo(0, 1.28, 0.3, 1.36)
    front.quadraticCurveTo(0.2, 0.7, 0.03, 0.16)
    front.lineTo(-0.03, 0.16)
    front.quadraticCurveTo(-0.2, 0.7, -0.3, 1.36)
    const bib = new THREE.ExtrudeGeometry(front, {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
      curveSegments: 16,
    })
    const p = bib.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const radius =
        0.44 +
        0.18 * Math.sin(Math.min(1, y / 1.15) * Math.PI * 0.5) -
        Math.max(0, y - 1.1) * 0.5
      p.setZ(
        i,
        p.getZ(i) +
          Math.sqrt(Math.max(0.01, radius * radius - p.getX(i) ** 2)) * 0.76,
      )
    }
    bib.computeVertexNormals()
    coat.add('ivory', bib)
    for (let i = 0; i < 4; i++)
      coat.add('gold', new THREE.SphereGeometry(0.028, 12, 8), {
        at: [0, 0.42 + i * 0.22, 0.375 + i * 0.026],
      })
    for (const side of [-1, 1]) {
      coat.add(
        'lacquer',
        tube(
          [
            [side * 0.1, 0.3, 0.4],
            [side * 0.27, 0.85, 0.46],
            [side * 0.36, 1.22, 0.4],
            [side * 0.2, 1.42, 0.2],
          ],
          0.055,
        ),
      )
      for (let i = 0; i < 3; i++)
        coat.add('gold', new THREE.SphereGeometry(0.036, 12, 8), {
          at: [side * (0.27 + i * 0.03), 0.35 + i * 0.2, 0.34 + i * 0.01],
        })
      // Epaulettes with fringe.
      coat.add(
        'gold',
        new THREE.SphereGeometry(0.25, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        { at: [side * 0.6, 1.2, 0], scale: [1.1, 0.55, 1] },
      )
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2
        coat.add('gold', new THREE.CylinderGeometry(0.018, 0.024, 0.16, 6), {
          at: [side * 0.6 + Math.cos(a) * 0.25, 1.13, Math.sin(a) * 0.23],
        })
      }
    }
    this.torso.add(coat.cast(kit, { shadow: true }))
    this.torso.position.y = 1.3
    this.group.add(this.torso)

    // ---- head: ivory face, brass crown, lamps for eyes
    const skull = new Sculptor()
    skull.add('gold', new THREE.CylinderGeometry(0.13, 0.17, 0.2, 18), {
      at: [0, -0.02, 0],
    })
    skull.add('ivory', new THREE.SphereGeometry(0.36, 36, 26), {
      at: [0, 0.38, 0],
      scale: [0.94, 1.12, 0.94],
    })
    skull.add('gold', new THREE.TorusGeometry(0.345, 0.03, 10, 40), {
      at: [0, 0.5, 0],
      turn: [Math.PI / 2, 0, 0],
      scale: [1, 1, 1],
    })
    skull.add('gold', new THREE.SphereGeometry(0.055, 14, 10), {
      at: [0, 0.33, 0.35],
      scale: [0.8, 1.3, 1.2],
    })
    for (const side of [-1, 1]) {
      skull.add('gold', new THREE.CylinderGeometry(0.09, 0.09, 0.07, 20), {
        at: [side * 0.345, 0.38, 0],
        turn: [0, 0, Math.PI / 2],
      })
      skull.add('lacquer', new THREE.SphereGeometry(0.095, 20, 14), {
        at: [side * 0.14, 0.43, 0.27],
        scale: [1, 1.15, 0.6],
      })
      // The moustache is structural.
      skull.add(
        'gold',
        tube(
          [
            [side * 0.015, 0.235, 0.36],
            [side * 0.13, 0.2, 0.36],
            [side * 0.27, 0.22, 0.3],
            [side * 0.36, 0.33, 0.24],
            [side * 0.31, 0.4, 0.26],
            [side * 0.27, 0.34, 0.29],
          ],
          0.03,
          false,
          40,
        ),
      )
    }
    skull.add('lacquer', new THREE.SphereGeometry(0.075, 14, 10), {
      at: [0, 0.135, 0.3],
      scale: [1.25, 0.4, 0.5],
    })
    this.head.add(skull.cast(kit, { shadow: true }))
    this.eyes = new THREE.MeshBasicMaterial()
    this.owned.push(this.eyes)
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.058, 16, 12),
        this.eyes,
      )
      eye.position.set(side * 0.14, 0.43, 0.31)
      eye.scale.set(1, 1.2, 0.5)
      this.head.add(eye)
      const brow = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.13, 4, 8),
        materials.gold,
      )
      brow.position.set(side * 0.14, 0.59, 0.31)
      brow.userData.side = side
      this.brows.push(brow)
      this.head.add(brow)
    }
    this.head.position.y = 1.5
    this.torso.add(this.head)

    // ---- the triangle virtuoso: white tie and a mane
    const maestro = new Sculptor()
    for (const side of [-1, 1])
      maestro.add('velvet', new THREE.ConeGeometry(0.095, 0.2, 14), {
        at: [side * 0.1, -0.08, 0.3],
        turn: [0, 0, (side * Math.PI) / 2],
        scale: [1, 1, 0.55],
      })
    maestro.add('gold', new THREE.SphereGeometry(0.045, 12, 8), {
      at: [0, -0.08, 0.33],
    })
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 9; i++) {
        const a = ((i - 4) / 4) * 1.45
        const lift = 0.62 + row * 0.055
        const back = -row * 0.13
        const reach = 0.42 + row * 0.13 + (i % 2) * 0.07
        maestro.add(
          'chrome',
          tube(
            [
              [Math.sin(a) * 0.28, lift, 0.16 + back],
              [
                Math.sin(a) * (0.33 + row * 0.03),
                lift + 0.24 - row * 0.02,
                0.02 + back,
              ],
              [Math.sin(a) * (0.4 + row * 0.04), lift + 0.2, -0.22 + back],
              [
                Math.sin(a) * 0.52,
                lift + 0.02 + (i % 2) * 0.1,
                -0.15 - reach + back * 0.4,
              ],
            ],
            0.05 - row * 0.004,
            false,
            18,
          ),
        )
      }
    const mane = maestro.cast(kit, { shadow: true })
    this.head.add(mane)
    const tails = new Sculptor()
    for (const side of [-1, 1])
      tails.add('lacquer', new THREE.ConeGeometry(0.27, 1.5, 14, 6), {
        at: [side * 0.22, -0.55, -0.28],
        turn: [Math.PI + 0.24, 0, side * 0.07],
        scale: [1, 1, 0.3],
      })
    const coatTails = tails.cast(kit, { shadow: true })
    this.torso.add(coatTails)
    this.outfits.set('triangle', [mane, coatTails])

    // ---- the cowbell legend: a hat with its own weather
    const rancher = new Sculptor()
    const brim = new THREE.CylinderGeometry(0.72, 0.72, 0.05, 48, 1)
    const b = brim.getAttribute('position')
    for (let i = 0; i < b.count; i++)
      b.setY(
        i,
        b.getY(i) +
          Math.abs(b.getX(i)) ** 2.4 * 0.55 -
          Math.abs(b.getZ(i)) ** 2 * 0.12,
      )
    brim.computeVertexNormals()
    rancher.add('ivory', brim, { at: [0, 0.66, 0], scale: [1, 1, 1.12] })
    rancher.add('ivory', new THREE.CylinderGeometry(0.3, 0.37, 0.44, 32), {
      at: [0, 0.88, 0],
    })
    rancher.add(
      'ivory',
      new THREE.SphereGeometry(0.3, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      { at: [0, 1.09, 0], scale: [1, 0.35, 1] },
    )
    rancher.add(
      'gold',
      new THREE.CylinderGeometry(0.378, 0.385, 0.09, 32, 1, true),
      { at: [0, 0.73, 0] },
    )
    rancher.add('gold', new THREE.SphereGeometry(0.075, 5, 4), {
      at: [0, 0.75, 0.38],
      scale: [1, 1, 0.4],
    })
    rancher.add('velvet', new THREE.TorusGeometry(0.2, 0.09, 10, 28), {
      at: [0, -0.02, 0.02],
      turn: [Math.PI / 2.2, 0, 0],
      scale: [1.1, 1, 0.8],
    })
    rancher.add('velvet', new THREE.ConeGeometry(0.26, 0.42, 3), {
      at: [0, -0.24, 0.3],
      turn: [Math.PI - 0.1, Math.PI, 0],
      scale: [1, 1, 0.3],
    })
    const hat = rancher.cast(kit, { shadow: true })
    this.head.add(hat)
    const belt = new Sculptor()
    belt.add('gold', new THREE.TorusGeometry(0.43, 0.05, 10, 40), {
      at: [0, 0.12, 0],
      turn: [Math.PI / 2, 0, 0],
      scale: [1, 0.76, 1.4],
    })
    belt.add('gold', cowbellGeometry(false), {
      at: [0, 0.1, 0.38],
      scale: 0.24,
    })
    const buckle = belt.cast(kit, { shadow: true })
    this.torso.add(buckle)
    this.outfits.set('cowbell', [hat, buckle])

    // ---- the sovereign of the knee: kitchen whites and one leg up
    const hatted = toque(kit)
    this.head.add(hatted)
    const medals = decorations(kit)
    this.torso.add(medals)
    const seated = kneeUp(kit)
    this.group.add(seated)
    this.outfits.set('spoons', [hatted, medals, seated])

    // ---- arms
    this.left = this.arm(kit, -1)
    this.right = this.arm(kit, 1)
    const beater = new Sculptor()
    beater.add('chrome', new THREE.CylinderGeometry(0.028, 0.028, 0.95, 10), {
      at: [0, 0.34, 0.03],
      turn: [0.2, 0, 0],
    })
    beater.add('gold', new THREE.SphereGeometry(0.05, 12, 8), {
      at: [0, 0.81, 0.125],
    })
    const stick = beater.cast(kit, { shadow: true })
    this.right.wrist.add(stick)
    this.beater = stick
    this.palm = openHand(kit, 1)
    this.right.wrist.add(this.palm)

    const triangle = new THREE.Group()
    const steel = new THREE.Mesh(
      triangleGeometry(1.35, 0.052, 130),
      materials.chrome,
    )
    steel.position.y = -0.78
    steel.castShadow = true
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.1, 0.012, 6, 20),
      materials.gold,
    )
    loop.position.y = -0.06
    triangle.add(steel, loop)
    this.left.wrist.add(triangle)
    this.held.set('triangle', triangle)

    const bell = new THREE.Group()
    const shell = new THREE.Mesh(cowbellGeometry(), materials.gold)
    shell.scale.set(0.74, 0.9, 0.74)
    shell.rotation.z = Math.PI / 2
    shell.position.set(0.42, 0.06, 0.12)
    shell.castShadow = true
    bell.add(shell)
    this.left.wrist.add(bell)
    this.held.set('cowbell', bell)

    const spoons = new THREE.Group()
    spoons.add(spoonPair(kit, 1.12))
    this.left.wrist.add(spoons)
    this.held.set('spoons', spoons)

    // ---- the cape
    const cloth = new THREE.PlaneGeometry(1.9, 2.5, 22, 18)
    cloth.translate(0, -1.25, 0)
    this.capeRest = Float32Array.from(cloth.getAttribute('position').array)
    this.cape = new THREE.Mesh(cloth, materials.velvet)
    this.cape.position.set(0, 1.36, -0.34)
    this.cape.castShadow = true
    this.torso.add(this.cape)
    this.setInstrument('triangle')
  }

  private arm(kit: Kit, side: number): Arm {
    const shoulder = new THREE.Group()
    const elbow = new THREE.Group()
    const wrist = new THREE.Group()
    const upper = new Sculptor()
    upper.add('lacquer', new THREE.SphereGeometry(0.17, 18, 12))
    upper.add('lacquer', new THREE.CylinderGeometry(0.14, 0.11, 0.6, 16), {
      at: [0, -0.32, 0],
    })
    upper.add('gold', new THREE.SphereGeometry(0.125, 16, 12), {
      at: [0, -0.64, 0],
    })
    shoulder.add(upper.cast(kit, { shadow: true }))
    const lower = new Sculptor()
    lower.add('lacquer', new THREE.CylinderGeometry(0.11, 0.13, 0.5, 16), {
      at: [0, -0.3, 0],
    })
    lower.add('ivory', new THREE.CylinderGeometry(0.145, 0.145, 0.1, 18), {
      at: [0, -0.56, 0],
    })
    lower.add('gold', new THREE.SphereGeometry(0.03, 10, 8), {
      at: [0, -0.56, 0.145],
    })
    elbow.add(lower.cast(kit, { shadow: true }))
    const hand = new Sculptor()
    hand.add('ivory', new THREE.SphereGeometry(0.125, 18, 12), {
      at: [0, 0, 0],
      scale: [0.9, 1, 0.75],
    })
    for (let i = 0; i < 4; i++)
      hand.add('ivory', new THREE.CapsuleGeometry(0.036, 0.09, 4, 8), {
        at: [-0.075 + i * 0.05, 0.06, 0.095],
        turn: [1.1, 0, 0],
      })
    hand.add('ivory', new THREE.CapsuleGeometry(0.038, 0.08, 4, 8), {
      at: [side * -0.11, 0.05, 0.05],
      turn: [0.5, 0, side * 0.7],
    })
    const fist = hand.cast(kit, { shadow: true })
    wrist.add(fist)
    elbow.position.y = -0.64
    wrist.position.y = -0.7
    shoulder.position.set(side * 0.62, 1.16, 0.02)
    elbow.add(wrist)
    shoulder.add(elbow)
    this.torso.add(shoulder)
    return { shoulder, elbow, wrist, fist }
  }

  setInstrument(id: HeroInstrumentId) {
    for (const [key, parts] of this.outfits)
      for (const part of parts) part.visible = key === id
    for (const [key, object] of this.held) object.visible = key === id
    const spoons = id === 'spoons'
    this.instrument = id
    this.standing.visible = !spoons
    this.beater.visible = !spoons
    this.right.fist.visible = !spoons
    this.palm.visible = spoons
  }
  strike(lane: number) {
    if (lane === 1 && this.strikeLane === 1 && this.strikeAge < 0.16)
      this.raking = 1
    this.strikeAge = 0
    this.strikeLane = lane
    this.ring = 1
  }
  miss() {
    this.slump = Math.min(1, this.slump + 0.5)
  }

  update(show: {
    time: number
    delta: number
    beat: number
    energy: number
    glory: number
    mood: number
    waiting: boolean
    still: boolean
  }) {
    const { delta, time } = show
    this.strikeAge += delta
    this.slump = damp(this.slump, 0, 1.3, delta)
    this.glory = damp(this.glory, show.glory, 4, delta)
    this.ring = damp(this.ring, 0, 5, delta)
    const move = show.still ? 0.25 : 1
    const beat = show.beat - Math.floor(show.beat)
    const bounce = Math.sin(beat * Math.PI) ** 2 * move * show.energy
    const sway = Math.sin((show.beat * Math.PI) / 2) * move
    const glory = this.glory
    // A stroke: up fast before nothing, down on the note, then a flourish away.
    const age = this.strikeAge
    const hit = Math.exp(-age * 16)
    const flourish =
      Math.min(1, age * 5) * Math.exp(-Math.max(0, age - 0.2) * 2.6)
    const side = this.strikeLane - 1

    this.group.position.y = bounce * 0.06
    this.torso.rotation.set(
      this.slump * 0.2 - glory * 0.14 + bounce * 0.03,
      sway * 0.09 * show.energy + side * hit * 0.12,
      sway * 0.025,
    )
    this.head.rotation.set(
      this.slump * 0.42 -
        glory * 0.24 -
        flourish * 0.09 +
        (show.waiting ? 0.1 : 0),
      show.waiting ? -0.35 : -0.12 + side * 0.12 * flourish,
      sway * 0.05,
    )
    const { left, right } = this
    if (this.instrument === 'spoons')
      this.playSpoons(time, delta, move, hit, flourish)
    else {
      const breathe = Math.sin(time * 1.7) * 0.03 * move
      // Left hand: the instrument, held out for all to behold.
      left.shoulder.rotation.set(
        -1.42 - glory * 1.2 + breathe + this.slump * 0.45,
        0,
        -0.32 - glory * 0.25,
      )
      left.elbow.rotation.set(-0.62 + glory * 0.5, 0, 0.12)
      left.wrist.rotation.set(
        2.04 + glory * 0.7 - this.slump * 0.45 - breathe,
        0.12,
        0.3 + glory * 0.2,
      )
      // Right hand: poised, striking, then away as if it burned.
      const ready = 1 - hit
      right.shoulder.rotation.set(
        -1.12 - ready * 0.2 - flourish * 0.7 - glory * 0.4 + this.slump * 0.5,
        0,
        0.42 * ready + flourish * 0.5 + glory * 0.35 - hit * 0.35,
      )
      right.elbow.rotation.set(
        -1.25 * ready - 0.75 * hit + flourish * 0.6,
        0,
        -0.5 - hit * 0.45 + flourish * 0.3,
      )
      right.wrist.rotation.set(
        0.5 + flourish * 0.4,
        0,
        0.55 * ready + hit * 1.1,
      )
    }
    if (this.instrument !== 'spoons')
      for (const object of this.held.values())
        object.rotation.z = Math.sin(time * 34) * this.ring * 0.05 * move

    for (const brow of this.brows) {
      const s = brow.userData.side as number
      brow.rotation.z =
        Math.PI / 2 + s * (0.2 - this.slump * 0.75 + glory * 0.35)
      brow.position.y =
        0.59 + flourish * 0.05 + glory * 0.04 - this.slump * 0.02
    }
    const blink = !show.still && Math.sin(time * 0.9) > 0.985 ? 0.15 : 1
    this.eyes.color
      .setRGB(1, 0.78, 0.36)
      .multiplyScalar(
        (1.6 + show.mood * 1.6 + glory * 4 + hit * 2) *
          blink *
          (1 - this.slump * 0.6),
      )

    this.swirlCape(time * move, show.energy, glory)
  }

  /** Bends an arm so the wrist arrives at a place in the torso's space. */
  private reach(arm: Arm, to: THREE.Vector3, bend: THREE.Vector3) {
    const { along, elbow, undo, whole, aim } = this.work
    const from = arm.shoulder.position
    along.copy(to).sub(from)
    const span = Math.min(along.length(), (UPPER + LOWER) * 0.995)
    along.normalize()
    const forward = (UPPER ** 2 - LOWER ** 2 + span ** 2) / (2 * span)
    const aside = Math.sqrt(Math.max(0, UPPER ** 2 - forward ** 2))
    // The elbow swings out on the side it was asked to.
    elbow.copy(bend).addScaledVector(along, -bend.dot(along)).normalize()
    elbow.multiplyScalar(aside).addScaledVector(along, forward)
    arm.shoulder.quaternion.setFromUnitVectors(
      DOWN,
      aim.copy(elbow).normalize(),
    )
    aim.copy(along).multiplyScalar(span).sub(elbow).normalize()
    aim.applyQuaternion(undo.copy(arm.shoulder.quaternion).invert())
    arm.elbow.quaternion.setFromUnitVectors(DOWN, aim)
    return whole
      .copy(arm.shoulder.quaternion)
      .multiply(arm.elbow.quaternion)
      .invert()
  }

  /** Knee, palm, knee, palm, and now and then the whole hand. */
  private playSpoons(
    time: number,
    delta: number,
    move: number,
    hit: number,
    flourish: number,
  ) {
    const { to, grip, bend, euler, turn } = this.work
    const { glory, slump } = this
    this.raking = damp(this.raking, 0, 5, delta)
    const target =
      this.strikeLane === 0
        ? ON_KNEE
        : this.strikeLane === 2
          ? ON_PALM
          : ON_FINGERS
    to.copy(RESTING).lerp(target, Math.min(1, hit * 1.25))
    if (this.strikeLane === 1) {
      // A rake runs down the fingers rather than knocking on them.
      const sweep = this.raking
        ? 0.5 + 0.5 * Math.sin(time * 37)
        : Math.min(1, this.strikeAge * 7)
      to.lerp(target, this.raking * 0.9)
      to.x -= sweep * 0.12 * (hit + this.raking)
      to.y -= sweep * 0.24 * (hit + this.raking)
      to.z += sweep * 0.1 * (hit + this.raking)
    }
    to.x -= flourish * 0.16
    to.y += flourish * 0.05 + Math.sin(time * 1.7) * 0.012 * move - slump * 0.14
    this.bowls.lerp(to, 1 - Math.exp(-delta * 46))
    // The grip hangs back from the bowls, wherever they are.
    const lean = (this.bowls.y - RESTING.y) * 0.75
    bend.set(0.86, lean + 0.1, 0.38).normalize()
    grip.copy(this.bowls).addScaledVector(bend, -SPOON_REACH)
    grip.y -= glory * 0.02
    turn.setFromUnitVectors(UP, bend)
    this.left.wrist.quaternion
      .copy(this.reach(this.left, grip, to.set(-0.75, -0.55, -0.35)))
      .multiply(turn)
    // The other hand waits above, open, and gives a little when it is hit.
    const struck = this.strikeLane === 0 ? 0 : hit
    to.copy(PALM)
    to.y += struck * 0.035 + glory * 0.05 - slump * 0.1
    euler.set(0.12 - struck * 0.1, -0.7, 0.05 + slump * 0.2)
    turn.setFromEuler(euler)
    grip.copy(to)
    this.right.wrist.quaternion
      .copy(this.reach(this.right, grip, bend.set(0.8, -0.3, 0.25)))
      .multiply(turn)
  }

  private swirlCape(time: number, energy: number, glory: number) {
    const position = this.cape.geometry.getAttribute('position')
    const rest = this.capeRest
    for (let i = 0; i < position.count; i++) {
      const x = rest[i * 3]!
      const y = rest[i * 3 + 1]!
      const fall = -y / 2.5
      const wind = (0.12 + 0.2 * energy + 0.75 * glory) * fall
      const wave = Math.sin(time * (2.2 + glory * 3) + fall * 3.5 + x * 1.6)
      const spread = 0.62 + fall * (0.3 + glory * 1.35)
      position.setXYZ(
        i,
        x * spread + wave * wind * 0.25,
        y * (1 - glory * 0.24 * fall),
        -0.08 -
          fall * (0.12 + glory * 0.7) +
          Math.cos(x * 7 + fall) * 0.07 * (0.4 + fall) +
          wave * wind * 0.4 +
          Math.abs(x) * 0.2 * (1 - fall),
      )
    }
    position.needsUpdate = true
    this.cape.geometry.computeVertexNormals()
  }

  dispose() {
    this.group.traverse((node) => (node as THREE.Mesh).geometry?.dispose())
    for (const material of this.owned) material.dispose()
  }
}
