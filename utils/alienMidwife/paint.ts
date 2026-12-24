// How it is drawn: painted cels over a pen line, with skin that light gets into. One
// program for everything there is, written once for whichever engine shows it. Holodeck
// hands it to Babylon, and the page on Kind Robots to the browser itself (gl.ts).

/** Moving parts one mesh can hang from: what a Quest's 256 uniform rows leave room for. */
export const PARTS = 44
/** Places at once where something presses into skin. */
export const DENTS = 6
export const SHADOWS = 10
export const LAMPS = 3
/** Numbers a part takes: three rows of a matrix (or a hose's four points), then its tint and glow. */
export const ROW = 16

/** The middle of her, and of him, and how far a breath reaches from there. */
const LUNGS = [
  { at: '0.0, 1.05, 1.55', r: '0.9' },
  { at: '-1.24, 1.15, 0.70', r: '0.38' },
] as const
export const VERTEX = `precision highp float;
attribute vec3 position; attribute vec3 normal; attribute vec4 color; attribute vec4 look; attribute float part;
uniform mat4 viewProjection; uniform mat4 world; uniform vec4 parts[${PARTS * 4}];
uniform vec4 dents[${DENTS}]; uniform vec4 pushes[${DENTS}]; uniform vec4 shake; uniform float time;
varying vec3 vOwn; varying vec3 vAt; varying vec3 vNormal; varying vec4 vColor; varying vec4 vLook;
vec3 swell(vec3 q, float r) { q /= r; return q * 2.3 * exp(-dot(q, q)); }
void main() {
  int p = int(part + 0.5) * 4;
  vec4 a = parts[p], b = parts[p + 1], c = parts[p + 2], d = parts[p + 3];
  float hose = step(7.5, look.w), kind = look.w - 8.0 * hose;
  vec3 at, n;
  if (hose > 0.5) {
    vec3 p0 = a.xyz, p1 = vec3(a.w, b.xy), p2 = vec3(b.zw, c.x), p3 = c.yzw;
    float t = position.y, s = clamp(t, 0.0, 1.0), u = 1.0 - s;
    vec3 along = p3 - p0, ahead = 3.0 * u * u * (p1 - p0) + 6.0 * u * s * (p2 - p1) + 3.0 * s * s * (p3 - p2);
    ahead = normalize(ahead + along * 0.001 + vec3(0.0, 1e-5, 0.0));
    // Across the plane it bends in, so that it never pinches where it turns.
    vec3 flat_ = cross(p1 - p0 + (p2 - p3) * 0.37, along) + cross(vec3(0.31, 0.17, 0.93), along) * 0.004;
    vec3 side = normalize(flat_ - ahead * dot(flat_, ahead)), other = cross(ahead, side);
    at = u * u * u * p0 + 3.0 * u * u * s * p1 + 3.0 * u * s * s * p2 + s * s * s * p3 + ahead * (t - s) * 0.6 + side * position.x + other * position.z;
    n = side * normal.x + other * normal.z + ahead * normal.y;
  } else {
    vec4 q = vec4(position, 1.0);
    at = vec3(dot(a, q), dot(b, q), dot(c, q));
    n = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal));
  }
  n = normalize(n + vec3(0.0, 1e-6, 0.0));
  float give = look.z;
  if (give > 0.001) {
    vec3 lean = vec3(0.0);
    for (int i = 0; i < ${DENTS}; i++) {
      vec3 q = at - dents[i].xyz; float r = max(dents[i].w, 0.001), w = exp(-dot(q, q) / (r * r)) * give;
      lean += q * (2.0 / (r * r)) * w * dot(pushes[i].xyz, n);
      at += pushes[i].xyz * w;
    }
    n = normalize(n + lean * 0.8);
    at += shake.xyz * give * (0.6 + 0.4 * sin(at.y * 9.0 - time * 21.0));
  }
  // Breath: they fill from the middle, and whatever is on them goes along.
  at += shake.w * (swell(at - vec3(${LUNGS[0].at}), ${LUNGS[0].r}) + swell(at - vec3(${LUNGS[1].at}), ${LUNGS[1].r}));
  vec4 there = world * vec4(at, 1.0), clip = viewProjection * there;
  if (kind > 0.5 && kind < 1.5) { there.xyz += mat3(world) * n * clamp(clip.w * 0.0019, 0.0007, 0.012); clip = viewProjection * there; }
  // What is printed lies on what is under it by its place in the pile, which holds where a hair's breadth would not.
  float pile = 0.0;
  if (kind > 1.5 && kind < 2.5) { pile = look.x; clip.z -= pile * 0.00001; }
  gl_Position = clip;
  vOwn = position; vAt = at; vNormal = n; vColor = vec4(color.rgb * d.rgb, color.a + d.a); vLook = vec4(look.x - pile, look.yz, kind);
}`

export const FRAGMENT = `precision highp float;
uniform float time; uniform vec3 eye; uniform vec4 lamps[${LAMPS * 2}]; uniform vec4 shadows[${SHADOWS}];
varying vec3 vOwn; varying vec3 vAt; varying vec3 vNormal; varying vec4 vColor; varying vec4 vLook;
const vec3 INK = vec3(0.105, 0.055, 0.145);
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0)), f.x), f.y), f.z);
}
void main() {
  float kind = vLook.w, glow = vColor.a;
  vec3 paint = vColor.rgb;
  if (kind > 0.5 && kind < 1.5) { gl_FragColor = vec4(INK + paint * glow * 0.25, 1.0); return; }
  vec3 n = normalize(vNormal), v = normalize(eye - vAt), light = vec3(0.0);
  // What glows in the room lights what is near it.
  for (int i = 0; i < ${LAMPS}; i++) { vec3 q = lamps[i * 2].xyz - vAt; float far = dot(q, q), r = lamps[i * 2].w; light += lamps[i * 2 + 1].rgb * max(0.0, 0.35 + 0.65 * dot(n, q * inversesqrt(far + 1e-4))) * r * r / (r * r + far * 3.0); }
  if (kind > 1.5 && kind < 2.5) { gl_FragColor = vec4(paint * (0.90 + light * 0.35 + glow * 0.25), 1.0); return; }
  if (kind > 2.5 && kind < 3.5) {
    vec2 tile = vAt.xz * 2.5, cell = floor(tile), f = abs(fract(tile) - 0.5); float wide = max(fwidth(tile.x), fwidth(tile.y));
    vec3 colour = mix(paint, vec3(0.93, 0.89, 0.80), mod(cell.x + cell.y, 2.0));
    float grout = smoothstep(0.47 - wide, 0.485, max(f.x, f.y)) * smoothstep(0.9, 0.2, wide); colour = mix(colour, vec3(0.30, 0.24, 0.36), grout * 0.7);
    float dark = 1.0;
    for (int i = 0; i < ${SHADOWS}; i++) { vec2 q = vAt.xz - shadows[i].xy; dark *= 1.0 - shadows[i].w * smoothstep(1.0, 0.45, length(q) / max(shadows[i].z, 0.001)); }
    float gleam = pow(max(0.0, dot(n, normalize(v + vec3(0.1, 0.95, 0.2)))), 60.0) * 0.25;
    gl_FragColor = vec4(colour * mix(vec3(0.34, 0.26, 0.46), vec3(1.0), dark) * (0.86 + light * 0.9) + gleam * dark, 1.0); return;
  }
  float facing = max(0.0, dot(n, v)), sun = dot(n, normalize(vec3(-0.35, 0.86, -0.42)));
  float shine = vLook.y, flesh = vLook.x;
  if (kind > 3.5) {
    float edge = pow(1.0 - abs(dot(n, v)), 2.2), streak = smoothstep(0.80, 0.86, noise(vec3(n.xz * 2.0, 1.0)) * 0.35 + abs(n.x * 0.8 + n.z * 0.5));
    gl_FragColor = vec4(mix(paint, vec3(1.0), streak * 0.6) + light * 0.4, clamp(edge * 0.75 + streak * 0.16 + 0.07 + glow, 0.0, 0.92)); return;
  }
  // Skin: veins under it, mottling on it, and a warm edge where light goes through.
  if (flesh > 0.02) {
    float grain = noise(vOwn * 21.0), way = noise(vOwn * 7.0 + grain * 0.35), vein = 1.0 - smoothstep(0.0, 0.055, abs(way - 0.5));
    float beat = 0.5 + 0.5 * sin(time * 2.6 - vOwn.y * 7.0);
    paint = mix(paint, paint * vec3(0.72, 0.56, 0.92), vein * flesh * 0.55);
    paint += vec3(0.10, 0.34, 0.40) * vein * flesh * beat * 0.35;
    paint *= 1.0 + (grain - 0.5) * 0.16 * flesh;
  }
  float lit = sun * 0.5 + 0.5 + flesh * 0.08;
  float some = smoothstep(0.30, 0.36, lit), most = smoothstep(0.62, 0.70, lit);
  vec3 dark = mix(paint * vec3(0.55, 0.48, 0.68), paint * vec3(0.72, 0.36, 0.50) + vec3(0.03, 0.0, 0.03), flesh), mid = paint * vec3(0.80, 0.74, 0.84), high = paint * vec3(1.06, 1.03, 0.98);
  vec3 colour = mix(mix(dark, mid, some), high, most);
  colour += paint * light * 1.25;
  float rim = pow(1.0 - facing, 3.0);
  colour += mix(vec3(0.16, 0.20, 0.26), vec3(1.0, 0.46, 0.42) * 0.42, flesh) * rim * (0.35 + 0.65 * some);
  vec3 half_ = normalize(v + vec3(-0.30, 0.90, -0.32)); float spec = max(0.0, dot(n, half_));
  colour += vec3(1.0, 0.98, 0.94) * smoothstep(0.55, 0.75, pow(spec, 26.0 + 90.0 * shine)) * shine * 0.85;
  colour += vec3(0.85, 0.95, 1.0) * smoothstep(0.70, 0.95, pow(max(0.0, dot(n, normalize(v + vec3(0.75, 0.25, -0.4)))), 40.0)) * shine * 0.28;
  // The room is darker toward the floor and in its corners.
  colour *= 0.80 + 0.20 * smoothstep(0.0, 1.1, vAt.y);
  colour = mix(colour, paint * 1.25 + vec3(0.10), clamp(glow, 0.0, 1.0) * 0.85);
  gl_FragColor = vec4(colour, 1.0);
}`
export const ATTRIBUTES = [
  'position',
  'normal',
  'color',
  'look',
  'part',
] as const
export const UNIFORMS = [
  'world',
  'viewProjection',
  'parts',
  'dents',
  'pushes',
  'shake',
  'time',
  'eye',
  'lamps',
  'shadows',
] as const
