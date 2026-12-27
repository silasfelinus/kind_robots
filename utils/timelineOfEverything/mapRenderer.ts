import { RELIEF_FILE, TODAY_FILE, type AtlasMap } from './maps'
import { mapCenterY, mapScale, type AtlasView } from './projection'

const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float scale;
uniform vec2 center;
uniform float flip;
uniform bool globe;
uniform float blend;
uniform sampler2D landA;
uniform sampler2D landB;
uniform sampler2D relief;
uniform sampler2D today;
uniform bool deepA;
uniform bool deepB;
uniform vec3 colorsA[6];
uniform vec3 colorsB[6];
out vec4 result;
const float PI = 3.141592653589793;
const float M = 0.8660254037844386;
float degPerPx;

float shore(sampler2D land, vec2 at, bool deep, float layer) {
  float v = 0.5 - at.y / PI;
  float row = deep ? (clamp(v, 0.0006, 0.9994) + layer) * 0.5 : v;
  float raw = textureLod(land, vec2(at.x / (2.0 * PI) + 0.5, row), 0.0).r;
  float s = raw * 2.0 - 1.0;
  return sign(s) * s * s * 9.0;
}
float grain(vec2 p) {
  return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453);
}
float ruled(float degrees, float every, float width) {
  float off = abs(fract(degrees / every + 0.5) - 0.5) * every;
  return 1.0 - smoothstep(width * 0.35, width * 1.1, off);
}
vec3 paint(sampler2D land, bool deep, vec3 colors[6], vec2 at) {
  float aa = degPerPx * 0.75;
  float d = shore(land, at, deep, 0.0);
  float onLand = smoothstep(-aa, aa, d);
  float off = max(-d, 0.0);
  vec3 sea;
  vec3 ground;
  float lod = max(0.0, log2(degPerPx * 3072.0 / 360.0));
  float rise = textureLod(relief, vec2(at.x / (2.0 * PI) + 0.5, 0.5 - at.y / PI), lod).r;
  if (deep) {
    float coast = shore(land, at, true, 1.0);
    sea = mix(colors[1], colors[2], exp(-off / 3.0) * 0.72);
    ground = mix(colors[3], colors[4], clamp(d / 2.4, 0.0, 1.0) * 0.8);
    float home = 1.0 - smoothstep(aa * 0.4, aa * 1.5, abs(coast));
    ground = mix(ground, colors[0], home * 0.34);
    onLand *= 0.4 + 0.6 * smoothstep(-0.1, 0.9, d);
  } else {
    float now = shore(today, at, false, 0.0);
    float drowned = smoothstep(aa, -aa, now);
    sea = mix(colors[1], colors[2], rise);
    float shade = (rise - 0.5) * (1.0 - drowned);
    ground = mix(colors[3], colors[4], clamp(0.62 + shade * 1.5, 0.0, 1.0));
    ground *= 1.0 + clamp(shade, -0.3, 0.3) * 0.8;
    float hatch = smoothstep(0.35, 0.5, abs(fract((gl_FragCoord.x + gl_FragCoord.y) / 7.0) - 0.5));
    ground = mix(ground, mix(colors[3], colors[2], 0.35 + hatch * 0.3), drowned * 0.8);
  }
  float rings = 0.0;
  for (int i = 0; i < 4; i++) {
    float ring = 0.55 + float(i) * (0.62 + float(i) * 0.09);
    rings = max(rings, (1.0 - smoothstep(aa * 0.5, aa * 1.6, abs(off - ring))) * (0.42 - float(i) * 0.1));
  }
  sea = mix(sea, colors[5], rings * (deep ? 0.35 : 0.6));
  vec3 color = mix(sea, ground, onLand);
  if (!deep) color = mix(color, colors[0], (1.0 - smoothstep(aa * 0.5, aa * 1.6, abs(d))) * 0.7);
  float lon = degrees(at.x);
  float lat = degrees(at.y);
  float lines = max(
    ruled(lat, 30.0, aa * 1.4),
    abs(lat) < 75.0 ? ruled(lon, 30.0, aa * 1.4 / max(cos(at.y), 0.1)) : 0.0
  );
  return mix(color, colors[5], lines * 0.15);
}
void main() {
  vec2 p = (gl_FragCoord.xy - size * 0.5) / scale * flip;
  degPerPx = degrees(1.0 / scale);
  vec2 at;
  float light = 1.0;
  float cover = 1.0;
  if (globe) {
    float r = length(p);
    float glow = exp(-max(r - 1.0, 0.0) * 16.0) * 0.45;
    if (r >= 1.0) {
      vec3 air = mix(colorsA[2], colorsB[2], blend);
      result = vec4(air * glow, glow * 0.8);
      return;
    }
    float z = sqrt(1.0 - r * r);
    float tilt = center.y;
    at.y = asin(clamp(p.y * cos(tilt) + z * sin(tilt), -1.0, 1.0));
    at.x = atan(p.x, z * cos(tilt) - p.y * sin(tilt)) + center.x;
    light = 0.4 + 0.68 * pow(z, 0.55);
    degPerPx /= max(z, 0.35);
    cover = smoothstep(0.0, 1.6, (1.0 - r) * scale);
  } else {
    p.y += center.y;
    float t = p.y / 1.2;
    float t2;
    float t6;
    for (int i = 0; i < 8; i++) {
      t2 = t * t;
      t6 = t2 * t2 * t2;
      t -= (t * (1.340264 - 0.081106 * t2 + t6 * (0.000893 + 0.003796 * t2)) - p.y)
        / (1.340264 - 0.243318 * t2 + t6 * (0.006251 + 0.034164 * t2));
    }
    t2 = t * t;
    t6 = t2 * t2 * t2;
    float stretch = 1.340264 - 0.243318 * t2 + t6 * (0.006251 + 0.034164 * t2);
    float lon = M * p.x * stretch / cos(t);
    float edgeX = (PI - abs(lon)) * cos(t) / (M * stretch) * scale;
    float edgeY = (1.3173627 - abs(p.y)) * scale;
    cover = clamp(min(edgeX, edgeY) + 0.5, 0.0, 1.0);
    if (cover <= 0.0) { result = vec4(0.0); return; }
    at = vec2(lon + center.x, asin(clamp(sin(t) / M, -1.0, 1.0)));
    light = 1.0 - 0.22 * smoothstep(0.55, 1.05, length(p / vec2(2.7066, 1.3173627)));
  }
  vec3 color = blend < 0.999 ? paint(landA, deepA, colorsA, at) : vec3(0.0);
  if (blend > 0.001) color = mix(color, paint(landB, deepB, colorsB, at), blend);
  color *= light * (0.965 + 0.07 * grain(gl_FragCoord.xy / 1.5));
  result = vec4(color * cover, cover);
}`

const NAMES = [
  'size',
  'scale',
  'center',
  'flip',
  'globe',
  'blend',
  'landA',
  'landB',
  'relief',
  'today',
  'deepA',
  'deepB',
  'colorsA',
  'colorsB',
] as const

const KEEP_TEXTURES = 8

const rgb = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)

const paletteOf = ({ palette: p }: AtlasMap) =>
  [p.ink, p.seaDeep, p.seaShallow, p.landLow, p.landHigh, p.line].flatMap(rgb)

const isDeep = (map: AtlasMap) => map.id.endsWith('ma')

export type AtlasRenderer = {
  load: (map: AtlasMap) => Promise<void>
  draw: (
    view: AtlasView,
    from: AtlasMap,
    to: AtlasMap,
    blend: number,
    moving: boolean,
  ) => void
  dispose: () => void
}

export function createAtlasRenderer(
  canvas: HTMLCanvasElement,
): AtlasRenderer | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
  })
  if (!gl) return null

  const program = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Atlas map shader failed', gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  )
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

  const uniforms = Object.fromEntries(
    NAMES.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof NAMES)[number], WebGLUniformLocation | null>
  gl.uniform1i(uniforms.landA, 0)
  gl.uniform1i(uniforms.landB, 1)
  gl.uniform1i(uniforms.relief, 2)
  gl.uniform1i(uniforms.today, 3)

  const textures = new Map<string, WebGLTexture>()
  const loading = new Map<string, Promise<void>>()
  let disposed = false

  function loadTexture(file: string, mipmap = false): Promise<void> {
    const known = loading.get(file)
    if (known) return known
    const job = new Promise<void>((resolve, reject) => {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.onload = () => {
        if (disposed) return resolve()
        const texture = gl!.createTexture()!
        gl!.activeTexture(gl!.TEXTURE4)
        gl!.bindTexture(gl!.TEXTURE_2D, texture)
        gl!.pixelStorei(gl!.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl!.NONE)
        gl!.pixelStorei(gl!.UNPACK_ALIGNMENT, 1)
        gl!.texImage2D(
          gl!.TEXTURE_2D,
          0,
          gl!.R8,
          gl!.RED,
          gl!.UNSIGNED_BYTE,
          image,
        )
        const set = (key: number, value: number) =>
          gl!.texParameteri(gl!.TEXTURE_2D, key, value)
        set(gl!.TEXTURE_WRAP_S, gl!.REPEAT)
        set(gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
        set(gl!.TEXTURE_MAG_FILTER, gl!.LINEAR)
        set(
          gl!.TEXTURE_MIN_FILTER,
          mipmap ? gl!.LINEAR_MIPMAP_LINEAR : gl!.LINEAR,
        )
        if (mipmap) gl!.generateMipmap(gl!.TEXTURE_2D)
        textures.set(file, texture)
        resolve()
      }
      image.onerror = () => {
        loading.delete(file)
        reject(new Error(`Map did not load: ${file}`))
      }
      image.src = file
    })
    loading.set(file, job)
    return job
  }

  function forgetOldTextures(needed: string[]) {
    const fixed = [RELIEF_FILE, TODAY_FILE, ...needed]
    for (const [file, texture] of textures) {
      if (textures.size <= KEEP_TEXTURES) return
      if (fixed.includes(file)) continue
      gl!.deleteTexture(texture)
      textures.delete(file)
      loading.delete(file)
    }
  }

  function touch(file: string) {
    const texture = textures.get(file)
    if (!texture) return null
    textures.delete(file)
    textures.set(file, texture)
    return texture
  }

  return {
    async load(map) {
      await Promise.all([
        loadTexture(RELIEF_FILE, true),
        loadTexture(TODAY_FILE),
        loadTexture(map.file),
      ])
    },
    draw(view, from, to, blend) {
      const bound = [from.file, to.file, RELIEF_FILE, TODAY_FILE].map(touch)
      if (disposed || bound.some((texture) => !texture)) return
      bound.forEach((texture, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, texture)
      })
      const { width, height } = canvas
      gl.viewport(0, 0, width, height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(uniforms.size, width, height)
      gl.uniform1f(
        uniforms.scale,
        mapScale(view.projection, width, height) * (view.zoom ?? 1),
      )
      gl.uniform2f(
        uniforms.center,
        (view.lon * Math.PI) / 180,
        view.projection === 'globe'
          ? (view.lat * Math.PI) / 180
          : mapCenterY(view),
      )
      gl.uniform1f(uniforms.flip, view.southUp ? -1 : 1)
      gl.uniform1i(uniforms.globe, view.projection === 'globe' ? 1 : 0)
      gl.uniform1f(uniforms.blend, blend)
      gl.uniform1i(uniforms.deepA, isDeep(from) ? 1 : 0)
      gl.uniform1i(uniforms.deepB, isDeep(to) ? 1 : 0)
      gl.uniform3fv(uniforms.colorsA, paletteOf(from))
      gl.uniform3fv(uniforms.colorsB, paletteOf(to))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      forgetOldTextures([from.file, to.file])
    },
    dispose() {
      disposed = true
      for (const texture of textures.values()) gl.deleteTexture(texture)
      textures.clear()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
