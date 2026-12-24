// The ward on a plain canvas, for a page with no engine of its own.
import { ATTRIBUTES, FRAGMENT, UNIFORMS, VERTEX } from './paint'
import type { Air, Sheet, Show } from './stage'
import type { Cast } from './mold'
import { cross, dot, unit } from './math'
import type { Vec3 } from './math'

/** The one source, as this kind of shader is written today. */
const modern = (source: string, fragment: boolean) =>
  '#version 300 es\n' +
  (fragment ? 'precision highp float;\nout vec4 seen;\n' : '') +
  source
    .replace('precision highp float;', fragment ? '' : 'precision highp float;')
    .replaceAll('attribute ', 'in ')
    .replaceAll('varying ', fragment ? 'in ' : 'out ')
    .replaceAll('gl_FragColor', 'seen')
const SIZES = { position: 3, normal: 3, color: 4, look: 4, part: 1 } as const
/** Looking along `look` from `eyes`, x to the right and z ahead; written a column at a time. */
export function camera(
  eyes: Readonly<Vec3>,
  look: Readonly<Vec3>,
  fov: number,
  aspect: number,
  near = 0.05,
  far = 30,
): Float32Array {
  const f = unit(look),
    r = unit(cross([0, 1, 0], f)),
    u = cross(f, r),
    t = 1 / Math.tan(fov / 2),
    x = -dot(r, eyes),
    y = -dot(u, eyes),
    z = -dot(f, eyes),
    a = (far + near) / (far - near),
    b = (-2 * far * near) / (far - near),
    s = t / aspect
  return Float32Array.of(
    r[0] * s,
    u[0] * t,
    f[0] * a,
    f[0],
    r[1] * s,
    u[1] * t,
    f[1] * a,
    f[1],
    r[2] * s,
    u[2] * t,
    f[2] * a,
    f[2],
    x * s,
    y * t,
    z * a + b,
    z,
  )
}

type Made = {
  vao: WebGLVertexArrayObject
  buffers: WebGLBuffer[]
  count: number
}
export class Painter {
  private readonly canvas: HTMLCanvasElement
  private readonly gl: WebGL2RenderingContext
  private program: WebGLProgram | null = null
  private readonly at = new Map<string, WebGLUniformLocation | null>()
  private readonly made = new Map<Cast, Made>()
  /** Dots to a pixel of the page: fewer where that is what it takes to keep moving. */
  scale = 1
  private slow = 0
  private quick = 0
  private readonly most: number
  lost = false
  private readonly gone = (e: Event) => {
    e.preventDefault()
    this.lost = true
  }
  private readonly back = () => {
    this.lost = false
    this.made.clear()
    this.build()
  }
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    if (!gl) throw new Error('This browser has no WebGL 2.')
    this.gl = gl
    this.most = Math.min(2, globalThis.devicePixelRatio || 1)
    this.scale = this.most
    canvas.addEventListener('webglcontextlost', this.gone)
    canvas.addEventListener('webglcontextrestored', this.back)
    this.build()
  }
  private build() {
    const gl = this.gl,
      program = gl.createProgram()!
    for (const [type, source] of [
      [gl.VERTEX_SHADER, modern(VERTEX, false)],
      [gl.FRAGMENT_SHADER, modern(FRAGMENT, true)],
    ] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (
        !gl.getShaderParameter(shader, gl.COMPILE_STATUS) &&
        !gl.isContextLost()
      )
        throw new Error(
          'The ward will not paint: ' + gl.getShaderInfoLog(shader),
        )
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    ATTRIBUTES.forEach((name, i) => gl.bindAttribLocation(program, i, name))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(
        'The ward will not link: ' + gl.getProgramInfoLog(program),
      )
    this.program = program
    for (const name of UNIFORMS)
      this.at.set(name, gl.getUniformLocation(program, name))
  }
  private hold(sheet: Sheet): Made {
    const known = this.made.get(sheet.mesh)
    if (known) return known
    const gl = this.gl,
      m = sheet.mesh,
      vao = gl.createVertexArray()!,
      buffers: WebGLBuffer[] = []
    gl.bindVertexArray(vao)
    ATTRIBUTES.forEach((name, i) => {
      const buffer = gl.createBuffer()!
      buffers.push(buffer)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(
        gl.ARRAY_BUFFER,
        m[
          (
            {
              position: 'positions',
              normal: 'normals',
              color: 'colors',
              look: 'looks',
              part: 'parts',
            } as const
          )[name]
        ],
        gl.STATIC_DRAW,
      )
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, SIZES[name], gl.FLOAT, false, 0, 0)
    })
    const index = gl.createBuffer()!
    buffers.push(index)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    const made = { vao, buffers, count: m.indices.length }
    this.made.set(m, made)
    return made
  }
  /** `spent`: how long the last frame took, in seconds. */
  draw(
    shows: readonly Show[],
    air: Air,
    eyes: Readonly<Vec3>,
    look: Readonly<Vec3>,
    fov: number,
    spent = 0,
  ) {
    const gl = this.gl,
      c = this.canvas
    if (this.lost || !this.program) return
    if (spent > 0.021 && spent < 0.2) {
      this.slow += spent
      this.quick = 0
    } else {
      this.slow = Math.max(0, this.slow - spent * 0.5)
      this.quick += spent
    }
    if (this.slow > 1.2 && this.scale > 0.7) {
      this.scale = Math.max(0.7, this.scale * 0.82)
      this.slow = 0
    } else if (this.quick > 12 && this.scale < this.most) {
      this.scale = Math.min(this.most, this.scale * 1.12)
      this.quick = 0
    }
    const w = Math.max(1, Math.round(c.clientWidth * this.scale)),
      h = Math.max(1, Math.round(c.clientHeight * this.scale))
    if (c.width !== w || c.height !== h) {
      c.width = w
      c.height = h
    }
    gl.viewport(0, 0, w, h)
    gl.clearColor(0.05, 0.03, 0.08, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.enable(gl.CULL_FACE)
    gl.frontFace(gl.CW)
    gl.useProgram(this.program)
    const u = (name: string) => this.at.get(name) ?? null
    gl.uniformMatrix4fv(
      u('viewProjection'),
      false,
      camera(eyes, look, fov, w / h),
    )
    gl.uniformMatrix4fv(
      u('world'),
      false,
      Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1),
    )
    gl.uniform3f(u('eye'), eyes[0], eyes[1], eyes[2])
    gl.uniform1f(u('time'), air.time)
    gl.uniform4fv(u('dents'), air.dents)
    gl.uniform4fv(u('pushes'), air.pushes)
    gl.uniform4fv(u('lamps'), air.lamps)
    gl.uniform4fv(u('shadows'), air.shadows)
    for (const glass of [false, true]) {
      if (glass) {
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        gl.depthMask(false)
      } else {
        gl.disable(gl.BLEND)
        gl.depthMask(true)
      }
      for (const { sheet, shake } of shows) {
        if (!sheet.shown || sheet.glass !== glass) continue
        const made = this.hold(sheet)
        gl.uniform4fv(u('parts'), sheet.parts)
        gl.uniform4f(u('shake'), shake[0], shake[1], shake[2], shake[3])
        gl.bindVertexArray(made.vao)
        gl.drawElements(gl.TRIANGLES, made.count, gl.UNSIGNED_INT, 0)
      }
    }
    gl.depthMask(true)
    gl.bindVertexArray(null)
  }
  dispose() {
    const gl = this.gl
    this.canvas.removeEventListener('webglcontextlost', this.gone)
    this.canvas.removeEventListener('webglcontextrestored', this.back)
    for (const { vao, buffers } of this.made.values()) {
      gl.deleteVertexArray(vao)
      for (const b of buffers) gl.deleteBuffer(b)
    }
    this.made.clear()
    gl.deleteProgram(this.program)
  }
}
