// Everything the spoons bring with them: the cutlery itself, the maestro's
// kitchen whites and one raised knee, the hand that is played, and a banquet
// laid either side of the stage.
import * as THREE from 'three'
import { spoonShape } from '../hero/spoon-shape'
import type { SpoonPart } from '../hero/spoon-shape'
import { Sculptor, tube } from './kit'
import type { Kit } from './kit'

export function spoonGeometry(
  part: SpoonPart = 'whole',
  detail = 1,
): THREE.BufferGeometry {
  const shape = spoonShape(part, detail)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(shape.positions, 3),
  )
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(shape.uvs, 2))
  geometry.setIndex(shape.indices)
  geometry.computeVertexNormals()
  return geometry
}

/** Two spoons back to back in one fist, bowls up along +y from the grip. */
export function spoonPair(kit: Kit, length: number): THREE.Group {
  const pair = new Sculptor()
  for (const side of [-1, 1])
    pair.add('silver', spoonGeometry(), {
      at: [0, length * 0.3, side * 0.055 * length],
      turn: [Math.PI + side * 0.1, side > 0 ? 0 : Math.PI, 0],
      scale: length,
    })
  return pair.cast(kit, { shadow: true })
}

/** An open hand, palm down, fingers spread toward +z. */
export function openHand(kit: Kit, side: number): THREE.Group {
  const hand = new Sculptor()
  hand.add('ivory', new THREE.SphereGeometry(0.15, 22, 14), {
    at: [0, 0, 0.08],
    scale: [0.95, 0.36, 1.05],
  })
  for (let i = 0; i < 4; i++) {
    const spread = (i - 1.5) * 0.2
    const base = new THREE.Vector3((i - 1.5) * 0.068, 0, 0.19)
    const reach = 0.25 - Math.abs(i - 1.4) * 0.028
    hand.add(
      'ivory',
      tube(
        [
          [base.x, 0.005, base.z],
          [base.x + Math.sin(spread) * reach * 0.5, 0.03, base.z + reach * 0.5],
          [base.x + Math.sin(spread) * reach, 0.012, base.z + reach],
        ],
        0.034,
        false,
        12,
      ),
    )
    hand.add('ivory', new THREE.SphereGeometry(0.036, 12, 8), {
      at: [base.x + Math.sin(spread) * reach, 0.012, base.z + reach],
    })
    hand.add('gold', new THREE.TorusGeometry(0.036, 0.009, 6, 16), {
      at: [base.x + Math.sin(spread) * 0.03, 0.01, base.z + 0.03],
      turn: [0, spread, 0],
    })
  }
  hand.add(
    'ivory',
    tube(
      [
        [side * -0.1, 0, 0.03],
        [side * -0.19, -0.01, 0.1],
        [side * -0.21, -0.005, 0.2],
      ],
      0.037,
      false,
      12,
    ),
  )
  return hand.cast(kit, { shadow: true })
}

/** A chef's hat of real ambition, worn over an ivory brow. */
export function toque(kit: Kit): THREE.Group {
  const hat = new Sculptor()
  hat.add('ivory', new THREE.CylinderGeometry(0.375, 0.36, 0.34, 40, 1, true), {
    at: [0, 0.76, 0],
  })
  const outline = [
    [0.36, 0],
    [0.5, 0.07],
    [0.6, 0.2],
    [0.62, 0.34],
    [0.54, 0.48],
    [0.36, 0.56],
    [0.14, 0.585],
    [0.001, 0.57],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  const puff = new THREE.LatheGeometry(
    new THREE.SplineCurve(outline).getPoints(26),
    132,
  )
  const p = puff.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    const angle = Math.atan2(z, x)
    const high = p.getY(i) / 0.58
    // Eleven pleats, each let go a little differently, and the whole leaning.
    const pleat =
      1 +
      0.075 * Math.cos(angle * 11) * (1 - high * 0.55) +
      0.04 * Math.sin(angle * 3 + 1)
    p.setXYZ(i, x * pleat + high * high * 0.09, p.getY(i), z * pleat)
  }
  puff.computeVertexNormals()
  hat.add('ivory', puff, { at: [0, 0.91, 0] })
  for (const y of [0.6, 0.915])
    hat.add('gold', new THREE.TorusGeometry(0.374, 0.018, 8, 48), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
    })
  // The house arms: two spoons crossed.
  for (const side of [-1, 1])
    hat.add('gold', spoonGeometry('whole', 0.6), {
      at: [side * 0.012, 0.765, 0.385 + side * 0.012],
      turn: [Math.PI, Math.PI, side * 0.55],
      scale: 0.34,
    })
  return hat.cast(kit, { shadow: true })
}

/** Decorations: a sash of medal teaspoons, each earned. */
export function decorations(kit: Kit): THREE.Group {
  const chest = new Sculptor()
  chest.add('velvet', new THREE.TorusGeometry(0.2, 0.075, 10, 28), {
    at: [0, 1.44, 0.03],
    turn: [Math.PI / 2.2, 0, 0],
    scale: [1.1, 1, 0.8],
  })
  for (let i = 0; i < 5; i++) {
    const t = i / 4
    const x = -0.3 + t * 0.17
    const y = 1.12 - t * 0.26
    const z = 0.47 + t * 0.03
    chest.add('gold', new THREE.BoxGeometry(0.052, 0.045, 0.02), {
      at: [x, y, z],
    })
    chest.add('silver', spoonGeometry('whole', 0.5), {
      at: [x, y - 0.1, z + 0.02],
      turn: [0.12, 0, 0],
      scale: 0.19,
    })
  }
  return chest.cast(kit, { shadow: true })
}

/** Where the raised knee is, in the performer's own metres. */
export const KNEE = [-0.4, 1.47, 0.72] as const

/** One leg to stand on, one knee up on a footstool to be played. */
export function kneeUp(kit: Kit): THREE.Group {
  const legs = new Sculptor()
  legs.add('lacquer', new THREE.CylinderGeometry(0.2, 0.15, 1.25, 16), {
    at: [0.3, 0.72, 0],
    turn: [0, 0, 0.1],
  })
  legs.add('gold', new THREE.CylinderGeometry(0.17, 0.2, 0.1, 16), {
    at: [0.36, 0.17, 0],
  })
  legs.add('lacquer', new THREE.SphereGeometry(0.21, 18, 12), {
    at: [0.38, 0.09, 0.12],
    scale: [0.85, 0.55, 1.6],
  })
  legs.add(
    'lacquer',
    tube(
      [
        [-0.24, 1.32, 0],
        [-0.32, 1.42, 0.36],
        [KNEE[0], KNEE[1] - 0.05, KNEE[2] - 0.04],
      ],
      0.18,
      false,
      24,
    ),
  )
  legs.add(
    'lacquer',
    tube(
      [
        [KNEE[0], KNEE[1] - 0.06, KNEE[2] - 0.03],
        [-0.41, 1.1, 0.8],
        [-0.42, 0.78, 0.78],
      ],
      0.14,
      false,
      20,
    ),
  )
  // The knee itself is brass: it is an instrument.
  legs.add('gold', new THREE.SphereGeometry(0.205, 28, 18), {
    at: [KNEE[0], KNEE[1] - 0.03, KNEE[2] - 0.02],
    scale: [1, 0.9, 1],
  })
  legs.add('carved', new THREE.TorusGeometry(0.2, 0.026, 8, 32), {
    at: [KNEE[0] + 0.02, KNEE[1] - 0.05, KNEE[2] - 0.1],
    turn: [0.25, 0.15, 0],
  })
  legs.add('lacquer', new THREE.SphereGeometry(0.2, 18, 12), {
    at: [-0.42, 0.76, 0.93],
    scale: [0.85, 0.52, 1.6],
  })
  legs.add('velvet', new THREE.SphereGeometry(0.36, 28, 12), {
    at: [-0.42, 0.6, 0.86],
    scale: [1.05, 0.3, 1],
  })
  legs.add('carved', new THREE.CylinderGeometry(0.35, 0.3, 0.16, 28), {
    at: [-0.42, 0.51, 0.86],
  })
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2
    const x = -0.42 + Math.cos(a) * 0.24
    const z = 0.86 + Math.sin(a) * 0.24
    legs.add(
      'gold',
      tube(
        [
          [x, 0.45, z],
          [x + Math.cos(a) * 0.08, 0.28, z + Math.sin(a) * 0.08],
          [x + Math.cos(a) * 0.02, 0.12, z + Math.sin(a) * 0.02],
          [x + Math.cos(a) * 0.1, 0.03, z + Math.sin(a) * 0.1],
        ],
        0.032,
        false,
        16,
      ),
    )
  }
  return legs.cast(kit, { shadow: true })
}

/** Two tables laid for people who are not going to get to eat. */
export function banquet(kit: Kit): THREE.Group {
  const s = new Sculptor()
  for (const side of [-1, 1]) {
    const cx = side * 6.7
    const cz = -1.6
    const top = 1.72
    // A cloth to the floor, falling in folds.
    const cloth = new THREE.CylinderGeometry(1, 1.04, top, 160, 6, true)
    const p = cloth.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const angle = Math.atan2(p.getZ(i), p.getX(i))
      const down = 0.5 - p.getY(i) / top
      const c = Math.cos(angle)
      const n = Math.sin(angle)
      const fold = 1 + 0.035 * Math.sin(angle * 40) * down
      p.setX(i, Math.sign(c) * Math.abs(c) ** 0.28 * 2.35 * fold)
      p.setZ(i, Math.sign(n) * Math.abs(n) ** 0.28 * 0.78 * fold)
    }
    cloth.computeVertexNormals()
    s.add('ivory', cloth, { at: [cx, top / 2, cz] })
    s.add('ivory', new THREE.BoxGeometry(4.6, 0.06, 1.5), {
      at: [cx, top, cz],
    })
    // A velvet runner with a gilt hem.
    s.add('velvet', new THREE.BoxGeometry(4.3, 0.03, 0.62), {
      at: [cx, top + 0.04, cz],
    })
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * 1.45
      const domed = (i + (side > 0 ? 1 : 0)) % 2 === 0
      if (domed) {
        s.add('gold', new THREE.CylinderGeometry(0.56, 0.5, 0.05, 40), {
          at: [x, top + 0.08, cz + 0.12],
        })
        s.add(
          'silver',
          new THREE.SphereGeometry(
            0.47,
            40,
            18,
            0,
            Math.PI * 2,
            0,
            Math.PI / 2,
          ),
          { at: [x, top + 0.1, cz + 0.12], scale: [1, 0.86, 1] },
        )
        s.add('gold', new THREE.TorusGeometry(0.47, 0.026, 8, 44), {
          at: [x, top + 0.11, cz + 0.12],
          turn: [Math.PI / 2, 0, 0],
        })
        s.add('gold', new THREE.SphereGeometry(0.075, 14, 10), {
          at: [x, top + 0.55, cz + 0.12],
        })
        continue
      }
      // A candelabrum of five.
      s.add('gold', new THREE.CylinderGeometry(0.1, 0.24, 0.1, 24), {
        at: [x, top + 0.1, cz],
      })
      s.add('gold', new THREE.CylinderGeometry(0.035, 0.055, 1.25, 12), {
        at: [x, top + 0.72, cz],
      })
      s.add('gold', new THREE.SphereGeometry(0.1, 14, 10), {
        at: [x, top + 0.62, cz],
      })
      for (let arm = -2; arm <= 2; arm++) {
        const ax = x + arm * 0.27
        const lift = top + 1.36 - Math.abs(arm) * 0.13
        if (arm)
          s.add(
            'gold',
            tube(
              [
                [x, top + 0.72, cz],
                [x + arm * 0.16, top + 0.66, cz],
                [ax, lift - 0.3, cz],
                [ax, lift, cz],
              ],
              0.024,
              false,
              18,
            ),
          )
        s.add('gold', new THREE.CylinderGeometry(0.075, 0.04, 0.06, 14), {
          at: [ax, lift, cz],
        })
        s.add('ivory', new THREE.CylinderGeometry(0.034, 0.038, 0.32, 12), {
          at: [ax, lift + 0.18, cz],
        })
        s.add('lamp', new THREE.SphereGeometry(0.045, 10, 8), {
          at: [ax, lift + 0.42, cz],
          scale: [1, 2, 1],
        })
      }
    }
    // Places laid with nothing but spoons.
    for (let i = 0; i < 9; i++)
      s.add('silver', spoonGeometry('whole', 0.5), {
        at: [cx + (i - 4) * 0.47, top + 0.08, cz + 0.56],
        turn: [-Math.PI / 2, 0, 0],
        scale: 0.36,
      })
  }
  return s.cast(kit, { shadow: false })
}
