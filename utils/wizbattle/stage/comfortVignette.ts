// Closes the edges of the picture while somebody is thrown about, and opens them again: one ring in front of the eyes,
// and nothing at all the rest of the time. The same ring as Holodeck's, without the city it shares a shader with there.
import type { Node, Scene } from './babylon'
import { Constants, Mesh, ShaderMaterial, VertexData } from './babylon'

const VERTEX = `
precision highp float;
attribute vec3 position;
uniform mat4 world; uniform mat4 viewProjection;
varying float vOut;
void main() { vOut = length(position.xy); gl_Position = viewProjection * world * vec4(position, 1.0); }`
const FRAGMENT = `
precision highp float;
varying float vOut;
uniform float close;
void main() { float from = mix(1.9, 0.78, close); gl_FragColor = vec4(0.05, 0.02, 0.1, smoothstep(from, from + 0.55, vOut)); }`
const AROUND = 40

export class ComfortVignette {
  private readonly mesh: Mesh
  private readonly material: ShaderMaterial
  private level = 0
  enabled = true
  constructor(scene: Scene) {
    const data = new VertexData()
    const positions: number[] = []
    const indices: number[] = []
    for (let i = 0; i <= AROUND; i++) {
      const turn = (i / AROUND) * Math.PI * 2
      for (const r of [0.7, 4])
        positions.push(Math.sin(turn) * r, Math.cos(turn) * r, 0)
      const at = i * 2
      if (i < AROUND) indices.push(at, at + 1, at + 3, at, at + 3, at + 2)
    }
    data.positions = positions
    data.indices = indices
    this.mesh = new Mesh('comfort-vignette', scene)
    data.applyToMesh(this.mesh)
    this.material = new ShaderMaterial(
      'comfort-edge',
      scene,
      { vertexSource: VERTEX, fragmentSource: FRAGMENT },
      {
        attributes: ['position'],
        uniforms: ['world', 'viewProjection', 'close'],
        needAlphaBlending: true,
      },
    )
    this.material.backFaceCulling = false
    this.material.disableDepthWrite = true
    this.material.depthFunction = Constants.ALWAYS
    this.mesh.material = this.material
    this.mesh.isPickable = false
    this.mesh.alwaysSelectAsActiveMesh = true
    this.mesh.renderingGroupId = 3
    this.mesh.position.z = 1
    this.mesh.setEnabled(false)
  }
  /** `want` is how far to close, 0 to 1; `head` is the camera it rides on. */
  update(head: Node | null, want: number, seconds: number) {
    const target = this.enabled && head ? want : 0
    const time = target > this.level ? 0.12 : 0.3
    this.level += (target - this.level) * (1 - Math.exp(-seconds / time))
    const on = this.level > 0.02
    if (this.mesh.isEnabled(false) !== on) this.mesh.setEnabled(on)
    if (!on) return
    if (this.mesh.parent !== head) this.mesh.parent = head
    this.material.setFloat('close', this.level)
  }
  dispose() {
    this.mesh.dispose(false, true)
  }
}
