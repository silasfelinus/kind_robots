// How WizBattle is drawn: like the streets above it (streetShaders.ts), flat
// paint in steps of light, pen strokes where the light runs out and ink round
// every edge. The maze brings its light with it, worked out once; what goes off
// lights it for a moment through a few numbers that every material shares.
// No light, shadow or texture lookup is live except the painted posters.
import { Constants, Material, ShaderMaterial, Vector3 } from './babylon'
import type { Scene } from './babylon'

/** Flashes that light their surroundings at one time. */
export const FLASHES = 6
const INK_GLSL = /* glsl */ `
const vec3 INK = vec3(0.060, 0.035, 0.095);
float roll(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31); }
float lump(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(roll(i), roll(i + vec2(1.0, 0.0)), f.x), mix(roll(i + vec2(0.0, 1.0)), roll(i + 1.0), f.x), f.y); }`
const FLASH_GLSL = /* glsl */ `
uniform vec4 flashes[${FLASHES}]; uniform vec4 tones[${FLASHES}];
vec3 flashed(vec3 at, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${FLASHES}; i++) { vec3 way = flashes[i].xyz - at; float far = length(way), k = clamp(1.0 - far / max(flashes[i].w, 0.01), 0.0, 1.0); sum += tones[i].rgb * k * k * (0.35 + 0.65 * max(0.0, dot(n, way / max(far, 0.01)))); }
  return sum;
}`

/**
 * In third person the walls between the eyes and the body are left out. `from` is the eyes, `to` the middle of what has to
 * stay in sight (w: how far round it), `cutUp` the height under which nothing is left out, for a floor hides nobody. Only what
 * faces the eyes goes: walls along the line of sight stay, and so does the maze behind. Not in the headset's shader, where
 * leaving anything out costs the whole picture its speed.
 */
const CUT_GLSL = /* glsl */ `
uniform vec3 cutFrom; uniform vec4 cutTo; uniform float cutUp;
void giveWay(vec3 at) {
  if (at.y < cutUp) return;
  vec3 line = cutTo.xyz - cutFrom, off = at - cutFrom; float whole = length(line); line /= whole;
  float along = dot(off, line), round = length(off - line * along) / (cutTo.w * (0.45 + 0.55 * clamp(along / whole, 0.0, 1.0))), faces = abs(dot(normalize(cross(dFdx(at), dFdy(at))), line));
  float gone = (1.0 - smoothstep(0.82, 1.0, round)) * smoothstep(0.12, 0.34, faces) * (1.0 - smoothstep(whole - 0.35, whole - 0.05, along));
  gone = max(gone, 1.0 - smoothstep(0.9, 1.7, length(off)));
  vec2 p = mod(gl_FragCoord.xy, 4.0); float grid = mod(floor(p.x) * 5.0 + floor(p.y) * 7.0 + floor(p.x) * floor(p.y) * 2.0, 16.0) / 16.0;
  if (gone > grid * 0.96 + 0.02) discard;
}`
export const SOLID_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position; attribute vec3 normal; attribute vec4 color; attribute vec4 lights; attribute vec4 face; attribute vec2 rim;
uniform mat4 world; uniform mat4 viewProjection;
varying vec4 vPaint; varying vec3 vLight; varying vec2 vOn; varying vec2 vRim; varying float vLook; varying float vSeed; varying float vDeep; varying vec3 vAt;
${FLASH_GLSL}
void main() {
  vAt = position; vPaint = color; vOn = face.xy; vRim = rim; vLook = face.z; vSeed = face.w;
  vLight = lights.rgb + flashed(position, normal);
  vec3 at = position;
  //LOW
  gl_Position = viewProjection * world * vec4(at, 1.0);
  // In the arena's own metres, also where it is a model on a table.
  vDeep = gl_Position.w / length(world[0].xyz);
}`
/** Looks: 0 brick, 1 floor, 2 crate, 3 goo, 4 neon, 5 vault, 6 plain, 7 warning stripes, 8 drain. */
export const SOLID_FRAGMENT = /* glsl */ `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec4 vPaint; varying vec3 vLight; varying vec2 vOn; varying vec2 vRim; varying float vLook; varying float vSeed; varying float vDeep; varying vec3 vAt;
uniform float now; uniform float hype; uniform float fine;
${INK_GLSL}
//CUT
void main() {
  //GIVE WAY
  float look = floor(vLook + 0.5), seed = floor(vSeed + 0.5);
  vec2 px = fwidth(vOn) + 1e-5; float wide = max(px.x, px.y), near = smoothstep(34.0, 8.0, vDeep);
  // fine is nought on a headset that cannot keep up: the pen strokes and the grain go first.
  vec3 paint = vPaint.rgb; float line = 0.0, grain = fine > 0.5 ? lump(vOn * 3.1 + seed * 7.7) : 0.5, glow = vPaint.a, slime = 0.0, shine = 0.0;
  if (look < 0.5) {
    // Old sewer brick: courses of 0.36 m, every other one shifted, and some that are missing.
    float row = floor(vOn.y / 0.36), shift = mod(row, 2.0) * 0.42; vec2 id = vec2(floor((vOn.x + shift) / 0.84), row), q = vec2(fract((vOn.x + shift) / 0.84) * 0.84, fract(vOn.y / 0.36) * 0.36);
    float edge = min(min(q.x, 0.84 - q.x), min(q.y, 0.36 - q.y)), a = roll(id + seed);
    line = (1.0 - smoothstep(0.018, 0.018 + wide * 1.2, edge)) * near * 0.85;
    paint *= 0.80 + 0.34 * a; if (a > 0.93) paint *= 0.55;
    // Slime comes down from the top in fingers, and has not stopped.
    float top = vRim.y > 0.0 ? vRim.y - vOn.y : 9.0, finger = 0.0;
    if (top < 3.1) finger = lump(vec2(vOn.x * 1.7 + seed * 3.0, seed)) * 1.0 + 0.5 * lump(vec2(vOn.x * 5.0, seed + 4.0));
    float reach = max(0.0, finger - 0.62) * 3.4 + 0.05 * sin(now * 0.7 + vOn.x * 3.0);
    slime = smoothstep(0.02, 0.0, top - reach) * step(0.05, reach); line = max(line * (1.0 - slime), (1.0 - smoothstep(0.02, 0.05, abs(top - reach))) * step(0.05, reach));
  } else if (look < 1.5) {
    // Grid paper: a square is two metres, ruled in chalk on wet slabs.
    vec2 q = abs(fract(vAt.xz / 2.0 + 0.5) - 0.5) * 2.0; float edge = min(q.x, q.y); vec2 id = floor(vAt.xz / 2.0);
    paint *= 0.82 + 0.26 * roll(id + 3.0) + 0.14 * (grain - 0.5);
    line = (1.0 - smoothstep(0.02, 0.02 + wide * 1.5, edge)) * near * 0.55;
    float chalk = (1.0 - smoothstep(0.012, 0.012 + wide, abs(edge - 0.10))) * near * step(0.35, lump(vAt.xz * 2.3)); paint = mix(paint, vec3(0.62, 0.86, 0.80), chalk * 0.38);
    float wet = smoothstep(0.56, 0.72, lump(vAt.xz * 0.42 + 9.0)); slime = wet * 0.55 * step(0.5, lump(vAt.xz * 1.1)); shine = wet;
  } else if (look < 2.5) {
    // Crates of plate, riveted by somebody paid by the rivet.
    vec2 q = min(vOn, vRim - vOn); float edge = min(q.x, q.y); line = (1.0 - smoothstep(0.015, 0.015 + wide, abs(edge - 0.16))) * near * 0.8;
    vec2 r = abs(fract(vOn / 0.33) - 0.5) * 0.33; if (edge < 0.15) line = max(line, (1.0 - smoothstep(0.028, 0.028 + wide, length(r))) * near * 0.7);
    float x = abs(fract((vOn.x + vOn.y) / 1.4) - 0.5); paint *= edge > 0.18 ? 0.86 + 0.16 * step(0.25, x) : 1.12; paint *= 0.9 + 0.2 * grain;
  } else if (look < 3.5) {
    vec2 p = vAt.xz * 0.9 + vec2(vAt.y); float a = lump(p + now * 0.22), b = lump(p * 2.3 - now * 0.31), swirl = a * 0.65 + b * 0.35;
    paint = mix(paint * 0.55, paint * 1.25, step(0.44, swirl)); paint = mix(paint, vec3(0.96, 1.0, 0.72), step(0.71, swirl)); line = (1.0 - smoothstep(0.012, 0.03, abs(swirl - 0.44))) * near * 0.8; glow = max(glow, 0.62);
  } else if (look < 4.5) { paint = mix(paint, vec3(1.0), 0.35 + 0.15 * sin(now * 3.0 + seed)); glow = 1.0; }
  else if (look < 5.5) { float rib = abs(fract(vAt.x / 4.0) - 0.5) * 4.0; paint *= 0.8 + 0.4 * smoothstep(1.5, 1.7, rib); line = (1.0 - smoothstep(0.03, 0.03 + wide, abs(rib - 1.6))) * 0.7 * near; paint *= 0.85 + 0.3 * grain; }
  else if (look < 6.5) paint *= 0.94 + 0.12 * grain;
  else if (look < 7.5) { float s = step(0.5, fract((vOn.x + vOn.y) / 0.5)); paint = mix(paint, INK * 1.5, s); }
  else {
    // The mouth of a drain turns, and pulls.
    vec2 q = (vOn - vRim * 0.5) / vRim.y; float r = length(q), turn = atan(q.y, q.x), arm = sin(turn * 3.0 + r * 14.0 - now * 5.0 + lump(q * 4.0) * 2.0);
    paint = mix(paint * 0.35, paint * 1.3, step(0.0, arm)); paint = mix(paint, vec3(1.0, 1.0, 0.85), step(0.86, arm)); line = (1.0 - smoothstep(0.03, 0.14, abs(arm))) * 0.6; glow = 0.9;
  }
  float most = max(vLight.r, max(vLight.g, vLight.b)), bright = 1.0 - exp(-most * 1.35), stroke = fine > 0.5 ? lump(vec2((vAt.x + vAt.y * 1.3 + vAt.z) * 7.0, (vAt.x - vAt.z) * 1.1)) : 0.5;
  float stepped = floor(bright * 4.0 + 0.5 + (stroke - 0.5) * 0.9 * near) / 4.0, value = mix(bright, stepped, 0.7);
  vec3 hue = vLight / (most + 1e-4), ooze = mix(vec3(0.42, 0.66, 0.05), vec3(0.78, 0.98, 0.14), step(0.55, grain));
  paint = mix(paint, ooze, slime); glow = max(glow, slime * 0.30);
  vec3 c = paint * mix(vec3(1.0), hue, 0.62) * (0.10 + 1.5 * value);
  c = mix(c, INK * (0.6 + paint * 0.6), smoothstep(0.34, 0.06, bright) * step(0.52, stroke) * near * 0.8);
  c += shine * hue * smoothstep(0.55, 1.0, bright) * 0.12;
  c = mix(c, paint * (1.0 + 0.25 * hype), glow);
  float ink = line;
  if (vRim.x > 0.0) { vec2 pen = max(vec2(0.045), px * 0.9), in_ = min(vOn, vRim - vOn), e = 1.0 - smoothstep(pen, pen + px, in_); ink = max(ink, max(e.x, e.y)); }
  c = mix(c, INK, ink * (look > 3.5 && look < 4.5 ? 0.3 : 0.94));
  float fog = 1.0 - exp(-max(vDeep - 9.0, 0.0) * 0.022);
  //RIM
  gl_FragColor = vec4(mix(c, mix(vec3(0.10, 0.13, 0.13), vec3(0.17, 0.08, 0.24), smoothstep(0.0, 8.0, vAt.y)), fog * 0.72 * (1.0 - glow * 0.55)), 1.0);
}`

/** Bodies: `limb` is the joint a point hangs from and which one that is (0 trunk, 1 and 2 legs, 3 the arm that shoots, 4 the other, 5 head, 6 loose bits). */
export const BODY_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position; attribute vec3 normal; attribute vec4 color; attribute vec4 limb;
uniform mat4 world; uniform mat4 viewProjection; uniform float now; uniform vec4 gait; uniform vec4 squash; uniform float outline; uniform float shrink; uniform vec3 home;
varying vec4 vPaint; varying vec3 vNormal; varying vec3 vAt; varying float vDeep; varying vec3 vOwn; varying vec3 vLight;
${FLASH_GLSL}
vec3 bend(vec3 p, vec3 j, float a) { vec3 q = p - j; float c = cos(a), s = sin(a); return j + vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z); }
void main() {
  vec3 p = position, n = normal; float kind = floor(limb.w + 0.5), a = 0.0;
  // gait: where in the stride, how hard it runs, how far up it looks, and its own number.
  float swing = sin(gait.x) * gait.y;
  if (kind == 1.0) a = swing * 0.95; else if (kind == 2.0) a = -swing * 0.95; else if (kind == 3.0) a = -gait.z; else if (kind == 4.0) a = swing * 0.7 - 0.15; else if (kind == 5.0) a = -gait.z * 0.6;
  if (a != 0.0) { p = bend(p, limb.xyz, a); n = bend(n, vec3(0.0), a); }
  float jiggle = (kind == 6.0 ? 1.0 : 0.35) * (0.6 + gait.y);
  p.x += 0.028 * jiggle * sin(now * 7.0 + position.y * 5.0 + gait.w); p.y += 0.022 * jiggle * sin(now * 8.3 + position.x * 6.0 + gait.w) + abs(cos(gait.x)) * 0.07 * gait.y;
  p *= vec3(squash.x, squash.y, squash.x);
  vec4 at = world * vec4(p, 1.0); vNormal = normalize((world * vec4(n, 0.0)).xyz);
  vDeep = (viewProjection * at).w / shrink;
  at.xyz += vNormal * outline * shrink * clamp(vDeep * 0.12, 0.5, 2.6);
  vAt = at.xyz; vPaint = color; vOwn = position; vLight = flashed(vAt - home, vNormal);
  gl_Position = viewProjection * at;
}`
export const BODY_FRAGMENT = /* glsl */ `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec4 vPaint; varying vec3 vNormal; varying vec3 vAt; varying float vDeep; varying vec3 vOwn; varying vec3 vLight;
uniform vec3 eye; uniform vec3 light; uniform vec4 state; uniform float now; uniform float outline; uniform vec3 rimTone;
${INK_GLSL}
void main() {
  if (outline > 0.0) { gl_FragColor = vec4(INK, 1.0); return; }
  vec3 n = normalize(vNormal), way = normalize(eye - vAt); float side = dot(n, normalize(vec3(0.35, 0.85, 0.25))) * 0.5 + 0.5, facing = clamp(dot(n, way), 0.0, 1.0);
  vec3 lit = light + vLight; float most = max(lit.r, max(lit.g, lit.b)), bright = (1.0 - exp(-most * 1.6)) * (0.45 + 0.75 * side), stroke = lump(vOwn.xy * 17.0 + vOwn.z * 9.0);
  float value = floor(bright * 3.0 + 0.55 + (stroke - 0.5) * 0.5) / 3.0;
  // More glow than there is means an eye, and what is over tells when it blinks: its white and its black shut together.
  float lid = step(1.5, vPaint.a), shut = lid * step(0.94, fract(now * 0.27 + fract(vPaint.a) * 7.0)), glow = lid > 0.5 ? (vPaint.a < 2.95 ? 0.3 : 0.0) * (1.0 - shut) : vPaint.a;
  vec3 paint = mix(vPaint.rgb, rimTone * 0.55, shut);
  vec3 c = paint * mix(vec3(1.0), lit / (most + 1e-4), 0.35) * (0.34 + 0.95 * value);
  // Wet all over: one hard highlight, and light coming through at the edge.
  c = mix(c, vec3(1.0), step(0.965, dot(reflect(-way, n), normalize(vec3(0.3, 0.9, 0.3)))) * 0.75);
  c = mix(c, rimTone, smoothstep(0.42, 0.20, facing) * 0.55);
  c = mix(c, paint * (1.05 + 0.25 * sin(now * 5.0 + vOwn.y * 8.0)), glow);
  // state: just hit, frozen, burning, and not to be touched yet.
  c = mix(c, vec3(1.0, 0.95, 0.9), state.x * 0.85);
  c = mix(c, vec3(0.62, 0.90, 1.0) * (0.5 + 0.6 * value), state.y * (0.45 + 0.35 * step(0.5, lump(vOwn.xy * 9.0))));
  c = mix(c, mix(vec3(1.0, 0.32, 0.05), vec3(1.0, 0.85, 0.25), step(0.55, lump(vOwn.xy * 6.0 - vec2(0.0, now * 4.0)))), state.z * 0.7 * step(0.42, lump(vOwn.xz * 5.0 + vec2(0.0, vOwn.y * 4.0 - now * 5.0))));
  c = mix(c, vec3(0.8, 1.0, 0.95), state.w * (0.35 + 0.35 * step(0.0, sin(vAt.y * 30.0 - now * 14.0))));
  float fog = 1.0 - exp(-max(vDeep - 12.0, 0.0) * 0.012);
  gl_FragColor = vec4(mix(c, vec3(0.15, 0.10, 0.20), fog * 0.5), 1.0);
}`

/** Everything in the air is one flat square each, all of them in one draw. `corner` is the square; the rest comes once for each. */
export const SPRITE_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position; attribute vec4 place; attribute vec4 along; attribute vec4 tint; attribute vec4 what;
uniform mat4 world; uniform mat4 view; uniform mat4 viewProjection; uniform vec3 eye; uniform vec3 rim;
varying vec2 vOn; varying vec4 vTint; varying vec4 vWhat;
void main() {
  // On a table all of it is smaller, and what is past the rim is not there.
  float k = length(world[0].xyz); if (rim.z > 0.0 && distance(place.xz, rim.xy) > rim.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 at = (world * vec4(place.xyz, 1.0)).xyz, line = (world * vec4(along.xyz, 0.0)).xyz, right = vec3(view[0][0], view[1][0], view[2][0]), up = vec3(view[0][1], view[1][1], view[2][1]);
  vec2 q = position.xy; float seen = 1.0, size = place.w * k, len = length(line);
  if (what.y > 0.5) { // Lies flat on something: along is which way that faces.
    vec3 n = line / max(len, 1e-6); vec3 r = normalize(abs(n.y) > 0.9 ? cross(n, vec3(0.0, 0.0, 1.0)) : cross(vec3(0.0, 1.0, 0.0), n)), u = cross(n, r); float c = cos(along.w), s = sin(along.w);
    at += (r * (q.x * c - q.y * s) + u * (q.x * s + q.y * c)) * size + n * 0.02 * k;
  } else if (len > 0.001 * k) { // Drawn out from its place, this far.
    vec3 way = line / len, over = cross(way, eye - at); over /= max(length(over), 1e-6);
    at += way * (q.x * 0.5 + 0.5) * len + over * q.y * size;
  } else { // Turned to whoever looks, and never so near that it is all they see.
    float most = what.x > 6.5 && what.x < 7.5 ? 0.26 : what.x > 5.5 && what.x < 6.5 ? 0.38 : what.x > 4.5 && what.x < 5.5 || what.x > 1.5 && what.x < 2.5 ? 0.42 : what.x > 0.5 && what.x < 1.5 ? 0.3 : 0.9;
    float far = length(eye - at); size = min(size, far * most); if (what.x < 10.5) seen = smoothstep(0.45, 1.7, far / k);
    float c = cos(along.w), s = sin(along.w); at += (right * (q.x * c - q.y * s) + up * (q.x * s + q.y * c)) * size;
  }
  vOn = q; vTint = vec4(tint.rgb, tint.a * seen); vWhat = what;
  gl_Position = viewProjection * vec4(at, 1.0);
}`
/** What: 0 glow, 1 ball, 2 flame, 3 ring, 4 goo, 5 star, 6 word, 7 smoke, 8 bolt, 9 streak, 10 splat, 11 mark. `what` is kind, flat, age (0 to 1), seed. */
export const SPRITE_FRAGMENT = /* glsl */ `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 vOn; varying vec4 vTint; varying vec4 vWhat;
uniform sampler2D words; uniform float now;
${INK_GLSL}
void main() {
  float kind = floor(vWhat.x + 0.5), age = vWhat.z, seed = vWhat.w, r = length(vOn), turn = atan(vOn.y, vOn.x), px = fwidth(r) + 1e-4, a = 0.0, solid = 1.0; vec3 c = vTint.rgb;
  if (kind < 0.5) { float k = clamp(1.0 - r, 0.0, 1.0); gl_FragColor = vec4(c * vTint.a * k * k * (1.0 + 2.0 * k * k), 0.0); return; }
  if (kind < 1.5) { a = 1.0 - smoothstep(0.97 - px, 0.97, r); float lit = dot(vOn, vec2(-0.45, 0.65)); c = mix(c * 0.62, c * 1.12, step(-0.12, lit)); c = mix(c, vec3(1.0), step(length(vOn - vec2(-0.32, 0.38)), 0.20)); c = mix(c, INK, smoothstep(0.76 - px, 0.78, r)); }
  else if (kind < 2.5) { float n = lump(vOn * 2.4 + vec2(seed * 9.0, seed * 5.0 - now * 6.0)), body = 1.0 - r - 0.55 * n * (0.4 + age); a = smoothstep(0.0, 0.10, body); c = mix(vec3(0.92, 0.16, 0.03), vec3(1.0, 0.52, 0.06), step(0.16, body)); c = mix(c, vec3(1.0, 0.90, 0.38), step(0.34, body)); c = mix(c, vec3(1.0, 1.0, 0.9), step(0.52, body)); solid = 0.55; }
  else if (kind < 3.5) { float w = 0.26 * (1.0 - age) + 0.02; a = (1.0 - smoothstep(w - px, w, abs(r - (1.0 - w)))) * step(r, 1.0); a *= step(age * 0.9, 0.35 + 0.65 * lump(vec2(turn * 3.0, seed * 7.0))); solid = 0.35; }
  else if (kind < 4.5) { float edge = 0.86 + 0.10 * sin(turn * 3.0 + seed * 20.0); a = 1.0 - smoothstep(edge - px, edge, r); c = mix(c, INK, smoothstep(edge - 0.24, edge - 0.22, r)); c = mix(c, vec3(1.0), step(length(vOn - vec2(-0.25, 0.32)), 0.16)); }
  else if (kind < 5.5) { float spikes = abs(fract(turn * 6.5 / 6.2831853 * 2.0 + seed) - 0.5) * 2.0, edge = mix(0.55, 0.98, spikes); a = 1.0 - smoothstep(edge - px, edge, r); c = mix(vec3(1.0), c, step(edge * 0.55, r)); c = mix(c, INK, smoothstep(edge - 0.11, edge - 0.09, r)); }
  else if (kind < 6.5) { vec2 cell = vec2(mod(seed, 2.0), floor(seed / 2.0)); vec4 t = texture2D(words, vec2((cell.x + vOn.x * 0.5 + 0.5) / 2.0, 1.0 - (cell.y + 0.5 - vOn.y * 0.5) / 8.0)); a = t.a; c = t.rgb; }
  else if (kind < 7.5) { float puff = 0.80 + 0.13 * abs(sin(turn * 2.5 + seed * 9.0)), hole = lump(vOn * 2.6 + seed * 11.0); a = (1.0 - smoothstep(puff - px, puff, r)) * step(age * 1.05, hole + 0.28); c = mix(c * 0.7, c, step(-0.1, dot(vOn, vec2(-0.4, 0.7)))); c = mix(c, INK, max(smoothstep(puff - 0.13, puff - 0.11, r), (1.0 - smoothstep(0.02, 0.07, abs(age * 1.05 - hole - 0.28))) * 0.9)); }
  else if (kind < 8.5) { float mid = (lump(vec2(vOn.x * 5.0 + seed * 31.0, floor(now * 30.0))) - 0.5) * 1.3 * (1.0 - vOn.x * vOn.x), d = abs(vOn.y - mid), k = clamp(1.0 - d * 2.2, 0.0, 1.0); gl_FragColor = vec4((c * k * k * 1.6 + vec3(1.0) * step(d, 0.10)) * (1.0 - age), step(d, 0.10) * 0.8 * (1.0 - age)); return; }
  else if (kind < 9.5) { float t = vOn.x * 0.5 + 0.5, w = mix(0.05, 1.0, t), k = clamp(1.0 - abs(vOn.y) / w, 0.0, 1.0); gl_FragColor = vec4(c * vTint.a * t * (k * 1.4 + step(0.55, k)), 0.35 * vTint.a * t * step(0.55, k)); return; }
  else if (kind < 10.5) { float edge = 0.44 + 0.30 * lump(vec2(cos(turn), sin(turn)) * 2.4 + seed * 17.0) + 0.24 * pow(lump(vec2(cos(turn), sin(turn)) * 5.0 + seed * 29.0), 3.0); a = 1.0 - smoothstep(edge - px, edge, r); c = mix(c, c * 0.68, smoothstep(edge - 0.16, edge - 0.14, r)); c = mix(c, vec3(1.0), step(lump(vOn * 4.0 + seed * 5.0), 0.16) * step(r, edge * 0.6)); c = mix(c, INK, smoothstep(edge - 0.07, edge - 0.06, r)); a *= step(age, 0.2 + 0.8 * lump(vOn * 5.0 + seed)); }
  else { float ring = 1.0 - smoothstep(0.05, 0.05 + px, abs(r - 0.86)), dash = step(0.35, fract(turn * 8.0 / 6.2831853 + now * 0.5)); a = ring * dash + (1.0 - smoothstep(0.12, 0.12 + px, r)); solid = 0.4; }
  a *= vTint.a; if (a < 0.01) discard;
  gl_FragColor = vec4(c * a, a * solid);
}`

const PAPER_VERTEX = /* glsl */ `
precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 world; uniform mat4 viewProjection; varying vec2 vUV; varying float vDeep; varying vec3 vAt;
void main() { vUV = uv; vAt = position; gl_Position = viewProjection * world * vec4(position, 1.0); vDeep = gl_Position.w; }`
const PAPER_FRAGMENT = /* glsl */ `
#extension GL_OES_standard_derivatives : enable
precision highp float; varying vec3 vAt; varying vec2 vUV; varying float vDeep; uniform sampler2D picture; uniform float bright;
//CUT
void main() {
  //GIVE WAY
  vec4 t = texture2D(picture, vUV); if (t.a < 0.02) discard; gl_FragColor = vec4(t.rgb * bright * t.a, t.a); }`
/** Goo over the whole view: when somebody is hurt, falls, or comes back. */
const VEIL_VERTEX = /* glsl */ `
precision highp float; attribute vec3 position; uniform mat4 world; uniform mat4 viewProjection; varying vec3 vWay;
void main() { vWay = position; gl_Position = viewProjection * world * vec4(position, 1.0); }`
const VEIL_FRAGMENT = /* glsl */ `
precision highp float; varying vec3 vWay; uniform vec4 tone; uniform float close; uniform float now;
${INK_GLSL}
void main() {
  vec3 d = normalize(vWay); float out_ = length(d.xy) , drip = lump(d.xy / max(out_, 1e-3) * 2.3 + vec2(7.0, now * 0.2)) * 0.35, from = mix(1.25, -0.35, close), k = out_ + drip;
  float a = smoothstep(from, from + 0.02, k); if (d.z < 0.0) a = step(0.02, close); if (a < 0.01) discard;
  vec3 c = mix(INK, tone.rgb, smoothstep(from + 0.03, from + 0.05, k)); c = mix(c, tone.rgb * 0.7, step(0.6, lump(d.xy * 5.0 + now * 0.3)));
  gl_FragColor = vec4(c * a * tone.a, a * tone.a);
}`

function made(
  scene: Scene,
  name: string,
  vertexSource: string,
  fragmentSource: string,
  attributes: string[],
  uniforms: string[],
  samplers: string[] = [],
  blend = false,
) {
  const material = new ShaderMaterial(
    'wiz-' + name,
    scene,
    { vertexSource, fragmentSource },
    {
      attributes,
      uniforms: ['world', 'viewProjection', ...uniforms],
      samplers,
      needAlphaBlending: blend,
    },
  )
  if (blend) {
    material.alphaMode = Constants.ALPHA_PREMULTIPLIED
    material.disableDepthWrite = true
    material.backFaceCulling = false
  }
  return material
}
const noFlash = new Array<number>(FLASHES * 4).fill(0)
const cutting = (fragment: string) =>
    fragment.replace('//CUT', CUT_GLSL).replace('//GIVE WAY', 'giveWay(vAt);'),
  CUTS = ['cutFrom', 'cutTo', 'cutUp']
/** The arena as a model (wizTable.ts): walls no higher than `low`, no vault, pipes or tubes, and nothing past the rim. */
const LOW_GLSL = /* glsl */ `
  float kind = floor(face.z + 0.5); bool wall = kind < 0.5 || kind > 7.5 || (kind > 5.5 && kind < 6.5 && abs(at.y - 4.5) < 0.02);
  if (kind > 3.5 && kind < 4.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (wall && at.y > low) { at.y = low; vRim.y = min(vRim.y, low); if (kind < 0.5) vOn.y = min(vOn.y, low); } else if (at.y > 2.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }`
export function tableMaterial(scene: Scene) {
  const m = made(
    scene,
    'solid-table',
    SOLID_VERTEX.replace(
      'attribute vec3 position;',
      'uniform float low; attribute vec3 position;',
    ).replace('//LOW', LOW_GLSL),
    SOLID_FRAGMENT.replace('//CUT', 'uniform vec3 table;')
      .replace(
        '//GIVE WAY',
        'float edge = table.z - distance(vAt.xz, table.xy); if (edge < 0.0) discard;',
      )
      .replace(
        '//RIM',
        'c = mix(c, vec3(0.78, 1.0, 0.23), smoothstep(0.35, 0.1, edge)); fog = 0.0;',
      ),
    ['position', 'normal', 'color', 'lights', 'face', 'rim'],
    ['now', 'hype', 'fine', 'flashes', 'tones', 'low', 'table'],
  )
  m.setFloat('now', 0)
  m.setFloat('fine', 1)
  m.setFloat('hype', 0)
  m.setArray4('flashes', noFlash)
  m.setArray4('tones', noFlash)
  return m
}
export function solidMaterial(scene: Scene, cut = false) {
  const m = made(
    scene,
    cut ? 'solid-cut' : 'solid',
    SOLID_VERTEX,
    cut ? cutting(SOLID_FRAGMENT) : SOLID_FRAGMENT,
    ['position', 'normal', 'color', 'lights', 'face', 'rim'],
    ['now', 'hype', 'fine', 'flashes', 'tones', ...(cut ? CUTS : [])],
  )
  m.setFloat('now', 0)
  m.setFloat('fine', 1)
  m.setFloat('hype', 0)
  m.setArray4('flashes', noFlash)
  m.setArray4('tones', noFlash)
  return m
}
export function bodyMaterial(scene: Scene, outline: number) {
  const m = made(
    scene,
    outline ? 'body-ink' : 'body',
    BODY_VERTEX,
    BODY_FRAGMENT,
    ['position', 'normal', 'color', 'limb'],
    [
      'now',
      'gait',
      'squash',
      'outline',
      'shrink',
      'eye',
      'light',
      'state',
      'rimTone',
      'home',
      'flashes',
      'tones',
    ],
  )
  m.setFloat('outline', outline)
  m.setFloat('shrink', 1)
  m.setFloat('now', 0)
  m.setArray4('flashes', noFlash)
  m.setArray4('tones', noFlash)
  // The ink is the inside of a slightly bigger body.
  if (outline)
    m.sideOrientation =
      Material.ClockWiseSideOrientation === m.sideOrientation
        ? Material.CounterClockWiseSideOrientation
        : Material.ClockWiseSideOrientation
  return m
}
export function spriteMaterial(scene: Scene, name: string) {
  const m = made(
    scene,
    'sprites-' + name,
    SPRITE_VERTEX,
    SPRITE_FRAGMENT,
    ['position', 'place', 'along', 'tint', 'what'],
    ['view', 'eye', 'now', 'rim'],
    ['words'],
    true,
  )
  m.setFloat('now', 0)
  m.setVector3('rim', Vector3.Zero())
  return m
}
export function paperMaterial(scene: Scene, name: string, cut = false) {
  const m = made(
    scene,
    'paper-' + name,
    PAPER_VERTEX,
    cut
      ? cutting(PAPER_FRAGMENT).replace(
          'giveWay(vAt);',
          'giveWay(vAt); if (dFdx(vUV.x) * dFdy(vUV.y) < dFdx(vUV.y) * dFdy(vUV.x)) discard; // The back of it, through a wall that gave way.\n',
        )
      : PAPER_FRAGMENT,
    ['position', 'uv'],
    ['bright', ...(cut ? CUTS : [])],
    ['picture'],
    true,
  )
  m.setFloat('bright', 1)
  return m
}
export function veilMaterial(scene: Scene) {
  const m = made(
    scene,
    'veil',
    VEIL_VERTEX,
    VEIL_FRAGMENT,
    ['position'],
    ['tone', 'close', 'now'],
    [],
    true,
  )
  m.depthFunction = Constants.ALWAYS
  return m
}
