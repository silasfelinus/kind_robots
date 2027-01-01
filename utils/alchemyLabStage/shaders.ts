// The room, the globes and the cauldron as light. Everything is measured in
// page pixels with y pointing down, the way the page lays out the shelves.

const NOISE = /* glsl */ `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  float sum = 0.0, size = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += size * noise(p);
    p = p * 2.03 + 17.1;
    size *= 0.5;
  }
  return sum;
}
vec3 cell(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float near = 9.0, next = 9.0, own = 0.0;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      vec2 o = vec2(hash(i + g), hash(i + g + 31.7));
      float d = length(g + o - f);
      if (d < near) { next = near; near = d; own = hash(i + g + 7.3); }
      else if (d < next) next = d;
    }
  return vec3(near, next - near, own);
}
mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}
`

export const QUAD_VERTEX = /* glsl */ `#version 300 es
in vec2 aCorner;
uniform vec2 uSize;
uniform vec4 uRect;
out vec2 vPixel;
void main() {
  vPixel = mix(uRect.xy, uRect.zw, aCorner);
  vec2 clip = vPixel / uSize * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`

/** Painted once per layout, then lit every frame. */
export const ROOM_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vPixel;
out vec4 color;
uniform vec4 uShelf;
uniform float uRows[6];
uniform float uEdge;
uniform vec4 uWindow;
uniform float uFloor;
uniform vec3 uTint;
uniform float uSeed;
${NOISE}
vec3 wood(vec2 p, vec3 dark, vec3 light) {
  float ring = fbm(vec2(p.x * 0.012, p.y * 0.12) + uSeed);
  float grain = noise(vec2(p.x * 0.02, p.y * 1.3));
  return mix(dark, light, ring * 0.75 + grain * 0.25);
}
float arch(vec2 p, vec4 box, float point) {
  vec2 c = (box.xy + box.zw) * 0.5;
  float half_ = (box.z - box.x) * 0.5;
  float top = box.y + half_ * point;
  float side = abs(p.x - c.x) - half_;
  if (p.y > top) return max(side, p.y - box.w);
  float r = half_ * (1.0 + point * point) * 0.5;
  vec2 q = vec2(abs(p.x - c.x) + r - half_, top - p.y);
  return max(length(q) - r, p.y - box.w);
}
void main() {
  vec2 p = vPixel;
  float plank = p.x / 74.0;
  float seam = abs(fract(plank) - 0.5) * 2.0;
  vec3 wall = wood(p.yx + floor(plank) * 91.0, vec3(0.085, 0.05, 0.045), vec3(0.25, 0.15, 0.115));
  wall *= 0.55 + 0.45 * smoothstep(1.0, 0.95, seam);
  vec3 c = wall;

  if (uWindow.z > uWindow.x) {
    float d = arch(p, uWindow, 0.95);
    if (d < 0.0) {
      float unit = (uWindow.z - uWindow.x) / 5.0;
      vec3 pane = cell(p / unit + 3.0);
      float pick = pane.z;
      vec2 mid = vec2((uWindow.x + uWindow.z) * 0.5, uWindow.y + (uWindow.z - uWindow.x) * 0.55);
      float ringed = length(p - mid) / unit;
      vec3 a = vec3(0.32, 0.16, 0.52), b = vec3(0.08, 0.34, 0.44), e = vec3(0.62, 0.32, 0.12);
      vec3 glass = mix(mix(a, b, smoothstep(0.2, 0.7, pick)), e, smoothstep(1.7, 0.6, ringed));
      glass *= 0.5 + 0.75 * fbm(p * 0.03);
      float lead = smoothstep(0.05, 0.1, pane.y);
      lead *= smoothstep(0.05, 0.12, abs(ringed - 1.75));
      lead *= smoothstep(1.5, 3.0, abs(p.x - mid.x));
      c = glass * lead + vec3(0.02);
    }
    float frame = smoothstep(9.0, 7.0, abs(d - 4.0));
    c = mix(c, vec3(0.21, 0.185, 0.19) * (0.7 + 0.5 * fbm(p * 0.08)), frame);
    c *= 1.0 - 0.5 * smoothstep(26.0, 8.0, d) * step(8.0, d);
  }

  if (uFloor > 0.0 && p.y > uFloor) {
    float depth = (p.y - uFloor) / 46.0;
    vec2 slab = vec2(p.x / (60.0 + depth * 26.0), pow(depth, 0.7) * 2.2);
    vec2 joint = abs(fract(slab + vec2(floor(slab.y) * 0.5, 0.0)) - 0.5);
    vec3 stone = vec3(0.16, 0.14, 0.155) * (0.65 + 0.8 * fbm(slab * 3.0 + floor(slab) * 7.0));
    stone *= smoothstep(0.5, 0.47, max(joint.x, joint.y));
    c = stone * smoothstep(0.0, 0.7, depth + 0.35);
  }

  if (uShelf.z > uShelf.x) {
    vec4 niche = uShelf;
    float inside = max(max(niche.x - p.x, p.x - niche.z), max(niche.y - p.y, p.y - niche.w));
    if (inside < 0.0) {
      vec3 back = wood(p.yx * 1.3 + 400.0, vec3(0.045, 0.028, 0.035), vec3(0.13, 0.078, 0.075));
      back += uTint * 0.05;
      float row = 0.0;
      for (int i = 0; i < 6; i++) {
        float y = p.y - uRows[i];
        if (y > 0.0 && y < uEdge) {
          vec3 board = wood(p + float(i) * 57.0, vec3(0.17, 0.09, 0.06), vec3(0.46, 0.27, 0.165));
          board *= 1.15 - y / uEdge * 0.6;
          back = mix(board, vec3(0.72, 0.53, 0.25), smoothstep(1.6, 0.6, abs(y - 1.0)) * 0.6);
          row = 1.0;
        }
        back *= 1.0 - 0.55 * smoothstep(uEdge * 1.9, 0.0, y - uEdge) * step(uEdge, y) * (1.0 - row);
      }
      back *= 0.55 + 0.45 * smoothstep(0.0, 30.0, -inside);
      c = back;
    }
    float post = smoothstep(8.0, 6.5, abs(inside - 5.0));
    vec3 trim = wood(p.yx * 0.7 + 90.0, vec3(0.16, 0.085, 0.06), vec3(0.4, 0.235, 0.15));
    trim += vec3(0.5, 0.36, 0.15) * smoothstep(1.4, 0.4, abs(inside - 1.5)) * 0.7;
    c = mix(c, trim, post);
    c *= 1.0 - 0.45 * smoothstep(30.0, 9.0, inside) * step(9.0, inside);
  }
  color = vec4(c, 1.0);
}`

export const LIGHT_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vPixel;
out vec4 color;
uniform sampler2D uRoom;
uniform vec2 uSize;
uniform vec4 uLights[8];
uniform vec3 uLightColors[8];
uniform float uLife;
uniform vec4 uWindow;
uniform vec4 uShelf;
uniform float uTime;
uniform float uGold;
uniform float uSnow;
uniform float uDisco;
uniform float uFull;
${NOISE}
vec3 flecks(vec2 p, float t) {
  vec2 q = p / 92.0 + vec2(t * 0.16, sin(t * 0.11) * 0.7);
  vec2 id = floor(q);
  vec2 off = fract(q) - 0.5 - 0.25 * (vec2(hash(id), hash(id + 5.0)) - 0.5);
  float spot = smoothstep(0.2, 0.12, max(abs(off.x), abs(off.y) * 1.3));
  float pick = hash(id + 9.0);
  vec3 tone = 0.5 + 0.5 * cos(6.2832 * (pick + vec3(0.0, 0.33, 0.67)));
  return tone * spot * step(0.3, hash(id + 2.0));
}
void main() {
  vec3 base = texture(uRoom, vec2(vPixel.x, uSize.y - vPixel.y) / uSize).rgb;
  vec3 light = vec3(0.5, 0.45, 0.54) + uLife * vec3(0.26, 0.22, 0.24);
  for (int i = 0; i < 8; i++) {
    vec2 away = vPixel - uLights[i].xy;
    float near = uLights[i].z;
    light += uLightColors[i] * uLights[i].w / (1.0 + dot(away, away) / (near * near));
  }
  if (uWindow.z > uWindow.x) {
    vec2 mid = vec2((uWindow.x + uWindow.z) * 0.5, uWindow.y);
    vec2 shaft = vPixel - mid;
    float spread = (uWindow.z - uWindow.x) * 0.45 + max(shaft.y, 0.0) * 0.22;
    float beam = smoothstep(spread, spread * 0.35, abs(shaft.x - shaft.y * 0.1));
    light += beam * smoothstep(-8.0, 40.0, shaft.y) * vec3(0.34, 0.27, 0.5) * (0.55 + uLife);
  }
  vec3 lit = base * light;
  float dull = dot(lit, vec3(0.3, 0.5, 0.2));
  lit = mix(vec3(dull), lit, 0.86 + uLife * 0.4);
  float inside = max(max(uShelf.x - vPixel.x, vPixel.x - uShelf.z), max(uShelf.y - vPixel.y, vPixel.y - uShelf.w));
  float wave = 0.5 + 0.5 * sin((vPixel.x + vPixel.y * 0.8) * 0.018 - uTime);
  lit += uFull * base * vec3(1.0, 0.72, 0.36) * (0.35 + 0.75 * wave * wave) * smoothstep(12.0, -6.0, inside);
  lit += uFull * vec3(1.0, 0.72, 0.34) * (0.16 + 0.2 * wave) * smoothstep(9.0, 2.0, abs(inside - 5.0));
  if (uGold > 0.0) {
    float value = dot(lit, vec3(0.35, 0.5, 0.15));
    vec3 gilt = mix(vec3(0.16, 0.07, 0.01), vec3(1.0, 0.72, 0.24), smoothstep(0.02, 0.42, value));
    gilt += vec3(1.0, 0.92, 0.6) * smoothstep(0.34, 0.75, value);
    float glint = noise(vPixel * 0.3 + 3.0) * noise(vPixel * 0.05 + uTime * 0.5);
    gilt += vec3(1.0, 0.9, 0.55) * smoothstep(0.58, 0.8, glint) * 0.7;
    lit = mix(lit, gilt * 0.92, uGold);
  }
  if (uSnow > 0.0) {
    // It lies on the floor and along whatever sticks out, not on the walls.
    float drift = smoothstep(0.84, 0.95, vPixel.y / uSize.y + 0.1 * fbm(vPixel * 0.02));
    drift = max(drift, 0.8 * smoothstep(0.24, 0.4, dot(base, vec3(0.4, 0.4, 0.2))) * (1.0 - step(uWindow.x - 12.0, vPixel.x) * step(vPixel.x, uWindow.z + 12.0)));
    lit = mix(lit, lit * vec3(0.8, 0.94, 1.2) + vec3(0.42, 0.48, 0.56) * drift, uSnow * 0.8);
  }
  if (uDisco > 0.0) {
    lit *= 1.0 - 0.32 * uDisco;
    lit += uDisco * 0.42 * flecks(vPixel, uTime);
  }
  vec2 edge = vPixel / uSize - 0.5;
  lit *= 1.0 - dot(edge, edge) * 0.75;
  color = vec4(lit, 1.0);
}`

export const GLOBE_VERTEX = /* glsl */ `#version 300 es
in vec2 aCorner;
in vec4 aPlace;
in vec4 aBright;
in vec4 aDeep;
in vec4 aMove;
in vec4 aState;
uniform vec2 uSize;
out vec2 vAt;
flat out vec4 vBright;
flat out vec4 vDeep;
flat out vec4 vMove;
flat out vec4 vState;
void main() {
  vAt = mix(vec2(-1.6, 1.6), vec2(1.6, -1.6), aCorner);
  float c = cos(aPlace.w), s = sin(aPlace.w);
  vec2 spun = vec2(vAt.x * c - vAt.y * s, vAt.x * s + vAt.y * c);
  vec2 pixel = aPlace.xy + vec2(spun.x, -spun.y) * aPlace.z;
  vec2 clip = pixel / uSize * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vBright = aBright;
  vDeep = aDeep;
  vMove = aMove;
  vState = aState;
}`

/**
 * aPlace x, y, radius, lean. aBright rgb, motion. aDeep rgb, seed.
 * aMove tilt x, tilt y, turn, stir. aState found, alpha, glow, painting.
 */
export const GLOBE_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vAt;
flat in vec4 vBright;
flat in vec4 vDeep;
flat in vec4 vMove;
flat in vec4 vState;
out vec4 color;
uniform float uTime;
uniform sampler2DArray uPaintings;
${NOISE}
vec3 inside(vec2 q, float t, out float shine) {
  vec3 bright = vBright.rgb, deep = vDeep.rgb;
  float seed = vDeep.a * 19.0;
  int motion = int(vBright.a + 0.5);
  float r = length(q);
  shine = 0.25;
  if (motion == 0) {
    float lick = fbm(vec2(q.x * 2.4 + seed, q.y * 1.7 - t * 1.5));
    float f = lick * 1.5 - abs(q.x) * (1.15 + q.y * 0.7) - q.y * 0.55 - 0.28;
    vec3 c = mix(deep * 0.25, deep, smoothstep(-0.35, 0.05, f));
    c = mix(c, bright, smoothstep(0.02, 0.32, f));
    c += vec3(1.0, 0.9, 0.7) * smoothstep(0.35, 0.8, f);
    shine = smoothstep(0.0, 0.5, f);
    return c;
  }
  if (motion == 1) {
    float level = 0.16 + vMove.x * q.x * 0.8 + sin(q.x * 5.0 + t * 2.0) * 0.035 + sin(q.x * 9.0 - t * 1.3) * 0.02;
    float under = level - q.y;
    vec3 c = mix(deep * 0.4, bright * 0.35, smoothstep(-0.9, 0.9, q.y));
    if (under > 0.0) {
      c = mix(bright, deep, smoothstep(0.0, 1.1, under));
      float web = cell(q * 3.2 + vec2(t * 0.2, t * 0.13 + seed)).y;
      c += bright * smoothstep(0.12, 0.0, web) * 0.35 * smoothstep(1.0, 0.0, under);
      vec2 b = vec2(q.x * 6.0 + seed, q.y * 3.0 - t * 0.5);
      float rise = smoothstep(0.16, 0.1, length(fract(b) - 0.5 - 0.25 * (hash(floor(b)) - 0.5))) * step(0.72, hash(floor(b) + 5.0));
      c += rise * 0.4;
      c += smoothstep(0.05, 0.0, under) * 0.55;
    }
    return c;
  }
  if (motion == 2) {
    vec2 w = q * 1.7 + seed;
    float a = fbm(w + vec2(t * 0.12, -t * 0.07));
    float b = fbm(w * 1.6 + a * 1.9 - vec2(t * 0.09, 0.0));
    shine = b;
    return mix(deep, bright, smoothstep(0.25, 0.72, b)) * (0.75 + 0.5 * a);
  }
  if (motion == 3) {
    float hill = -0.18 + (noise(vec2(q.x * 2.3 + seed, 1.0)) - 0.5) * 0.75;
    float under = hill - q.y;
    if (under < 0.0) {
      vec3 sky = mix(bright * 0.42, deep * 0.5, smoothstep(0.0, 1.0, -under));
      vec2 m = q * 6.0 + vec2(t * 0.18, seed);
      return sky + bright * smoothstep(0.09, 0.03, length(fract(m) - 0.5)) * step(0.8, hash(floor(m))) * 0.5;
    }
    float band = noise(vec2(q.x * 1.4 + seed, under * 7.0));
    vec3 c = mix(bright, deep, clamp(under * 0.95 + band * 0.45 - 0.1, 0.0, 1.0));
    c *= 0.8 + 0.4 * noise(q * 13.0 + seed);
    return c + smoothstep(0.06, 0.0, under) * bright * 0.55;
  }
  if (motion == 4) {
    vec3 c = mix(deep * 0.55, deep * 1.25, fbm(q * 1.8 + seed + t * 0.03));
    for (int i = 0; i < 3; i++) {
      float size = 3.0 + float(i) * 2.5;
      vec2 s = q * size + seed + vec2(t * 0.05 * float(i + 1), 0.0);
      vec2 id = floor(s);
      float on = step(0.62, hash(id + float(i) * 9.0));
      float wink = 0.55 + 0.45 * sin(t * 2.2 + hash(id) * 40.0);
      float d = length(fract(s) - 0.5 - 0.5 * (vec2(hash(id + 2.0), hash(id + 7.0)) - 0.5));
      c += bright * on * wink * (smoothstep(0.13, 0.0, d) + 0.02 / (d * d * 12.0 + 0.08));
    }
    return c;
  }
  if (motion == 5) {
    vec3 c = mix(deep * 0.28, bright * 0.2, smoothstep(-0.7, 1.0, q.y));
    float soil = -0.6 + 0.05 * sin(q.x * 7.0 + seed);
    for (int i = 0; i < 6; i++) {
      float n = float(i), at = (n - 2.5) * 0.24 + 0.09 * sin(seed + n * 4.0);
      float tall = 0.35 + 0.75 * hash(vec2(seed, n));
      float up = (q.y - soil) / tall;
      float bend = sin(up * 2.0 + t * 0.7 + n) * 0.09 * up + vMove.x * up * 0.3;
      float x = q.x - at * (1.0 + up * 0.25) - bend;
      if (up > 0.0 && up < 1.0) {
        vec3 leaf = mix(deep, bright, up * 0.8 + 0.2);
        c = mix(c, leaf * 0.75, smoothstep(0.03, 0.012, abs(x)));
        float knot = fract(up * 4.0 + n * 0.3) - 0.5;
        vec2 l = vec2(abs(x) - 0.06, knot * 0.18 * tall - abs(x) * 0.35);
        c = mix(c, leaf, smoothstep(1.0, 0.7, length(l / vec2(0.07, 0.032))));
      }
      vec2 head = vec2(x, q.y - soil - tall);
      c = mix(c, bright * 1.12, smoothstep(0.105, 0.08, length(head) + 0.02 * sin(atan(head.y, head.x) * 5.0)));
    }
    return mix(c, deep * 0.6, smoothstep(0.015, -0.015, q.y - soil));
  }
  if (motion == 6) {
    float beat = 0.5 + 0.5 * pow(0.5 + 0.5 * sin(t * 2.4 + seed), 3.0);
    float core = exp(-r * (3.4 - beat));
    vec3 c = mix(deep * 0.5, deep, fbm(q * 2.0 + seed + t * 0.1));
    c += bright * core * (0.9 + beat * 0.7);
    for (int i = 0; i < 5; i++) {
      float a = t * (0.5 + 0.13 * float(i)) + float(i) * 1.7 + seed;
      vec2 at = vec2(cos(a), sin(a * 1.3)) * (0.38 + 0.08 * float(i));
      c += bright * 0.012 / (dot(q - at, q - at) + 0.012);
    }
    shine = core;
    return c;
  }
  if (motion == 7) {
    float a = atan(q.y, q.x) + t * 0.12;
    float ray = fbm(vec2(a * 3.2 + seed, r * 1.3 - t * 0.6));
    ray = max(ray, fbm(vec2((a + 6.2832) * 3.2 + seed, r * 1.3 - t * 0.6)) * step(3.0, abs(a)));
    vec3 c = deep * (0.4 + 0.5 * (1.0 - r));
    c += bright * smoothstep(0.42, 0.75, ray) * smoothstep(1.05, 0.15, r);
    c += mix(bright, vec3(1.0), 0.6) * 0.085 / (r * r + 0.07);
    shine = 0.8;
    return c;
  }
  if (motion == 8) {
    vec3 c = mix(deep * 0.35, deep * 0.9, smoothstep(1.0, 0.0, r));
    for (int i = 0; i < 4; i++) {
      float n = float(i);
      vec2 e = turn(n * 0.9 + t * 0.16 * (mod(n, 2.0) * 2.0 - 1.0) + seed) * q;
      float squash = 0.35 + 0.65 * abs(cos(t * 0.42 + n * 1.2));
      e.y /= squash;
      float line = abs(length(e) - (0.82 - n * 0.17));
      float teeth = 0.012 * step(0.0, sin(atan(e.y, e.x) * (24.0 - n * 4.0)));
      c = mix(c, bright * (0.55 + 0.6 * squash), smoothstep(0.035, 0.012, line - teeth));
    }
    return c + bright * 0.018 / (r * r + 0.02);
  }
  if (motion == 9) {
    vec2 z = turn(t * 0.08 + seed) * q;
    vec3 v = cell(z * 2.7 + seed);
    float face = clamp(v.z + 0.28 * sin(t * 0.8 + v.z * 40.0) + 0.3 * (0.5 - v.x), 0.0, 1.0);
    vec3 c = mix(deep, bright, face * 0.85 + 0.1);
    c += smoothstep(0.07, 0.0, v.y) * bright * 0.7;
    shine = face;
    return c * (1.1 - r * 0.35);
  }
  if (motion == 10) {
    float a = atan(q.y, q.x), arm = 0.5 + 0.5 * sin(a * 2.0 + log(r + 0.04) * 4.2 + t * 0.9 + seed);
    arm *= 0.65 + 0.7 * noise(turn(t * 0.3) * q * 5.0 + seed);
    vec3 c = mix(deep * 0.55, mix(deep, bright, 0.5 + 0.5 * sin(a + t * 0.4)), smoothstep(0.2, 0.9, arm));
    c += bright * arm * 0.35;
    return c + mix(bright, vec3(1.0), 0.4) * 0.035 / (r * r + 0.035);
  }
  float ring = abs(r - 0.5 - 0.03 * sin(atan(q.y, q.x) * 3.0 + t));
  float a = atan(q.y, q.x);
  vec3 c = deep * (0.5 + 0.8 * smoothstep(0.45, 1.0, r) * fbm(q * 3.0 + seed + t * 0.08));
  c += bright * (0.55 + 0.45 * sin(a - t * 1.1)) * 0.03 / (ring + 0.03);
  return c * smoothstep(0.3, 0.5, r + 0.08);
}
void main() {
  vec2 p = vAt;
  float found = vState.x, r = length(p);
  vec4 result = vec4(0.0);

  float y = -p.y;
  if (y > 0.74 && y < 1.36) {
    float w = 0.0;
    if (y < 0.93) w = 0.56 + 0.05 * sin((y - 0.74) / 0.19 * 3.14159);
    else if (y < 1.05) w = 0.5 + 0.22 * smoothstep(0.93, 1.05, y);
    else if (y < 1.13) w = 0.79 - 0.5 * pow(abs(y - 1.09) * 10.0, 3.0);
    else w = 0.8 + 0.09 * smoothstep(1.13, 1.17, y) - 0.03 * smoothstep(1.3, 1.36, y);
    float k = p.x / w;
    float edge = smoothstep(1.0, 0.965, abs(k)) * smoothstep(1.36, 1.345, y);
    float lit = sqrt(max(0.0, 1.0 - k * k));
    float gleam = pow(max(0.0, 1.0 - abs(k + 0.42) * 2.3), 3.0) + 0.35 * pow(max(0.0, 1.0 - abs(k - 0.62) * 4.0), 2.0);
    vec3 brass = vec3(0.4, 0.27, 0.11) * (0.25 + lit * 0.95) + vec3(1.0, 0.8, 0.45) * gleam * 0.55;
    vec3 ebony = vec3(0.13, 0.075, 0.06) * (0.4 + lit) + vec3(0.6, 0.4, 0.28) * gleam * 0.25;
    vec3 base = y > 1.14 ? ebony : brass;
    base *= 0.62 + 0.38 * smoothstep(0.0, 0.05, abs(y - 0.94)) * smoothstep(0.0, 0.04, abs(y - 1.14));
    base += vBright.rgb * found * 0.22 * smoothstep(1.1, 0.74, y) * lit;
    base *= mix(0.42, 1.0, found);
    result = vec4(base * edge, edge);
  }

  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    float edge = smoothstep(1.0, 0.975, r);
    float rim = pow(1.0 - z, 2.4);
    vec2 bent = p * (0.98 - 0.2 * z);
    float t = uTime + vDeep.a * 50.0;
    vec3 c = vec3(0.0);
    float solid;
    if (found > 0.5) {
      float shine;
      if (vState.w >= 0.0) {
        vec2 uv = p * (0.47 + 0.03 * r * r) + 0.5 - vMove.xy * 0.05 * (1.0 - r);
        uv.y = 1.0 - uv.y;
        c = texture(uPaintings, vec3(clamp(uv, 0.0, 1.0), vState.w)).rgb;
        shine = 0.2;
      } else {
        c = inside(turn(vMove.z) * bent + vMove.xy * 0.14, t, shine);
      }
      c *= 1.0 - 0.45 * pow(r, 3.0);
      if (vMove.w > 0.01) {
        vec2 s = bent * 8.0 + vec2(sin(t * 1.3) * vMove.w, t * (0.6 + vMove.w) + vDeep.a * 9.0) - vMove.xy * 3.0;
        vec2 id = floor(s);
        float fleck = smoothstep(0.24, 0.1, length(fract(s) - 0.5)) * step(1.0 - 0.42 * vMove.w, hash(id));
        c = mix(c, mix(vBright.rgb, vec3(1.0), 0.7), fleck * 0.9);
      }
      solid = 0.97;
    } else {
      float hum = 0.5 + 0.5 * sin(uTime * 0.7 + vDeep.a * 40.0);
      c = vec3(0.035, 0.03, 0.05) + vec3(0.12, 0.11, 0.17) * fbm(bent * 1.6 + uTime * 0.04 + vDeep.a * 9.0) * (0.6 + 0.5 * hum);
      solid = 0.62;
    }
    vec3 glass = c;
    vec3 tint = found > 0.5 ? mix(vec3(0.8, 0.88, 1.0), vBright.rgb, 0.35) : vec3(0.42, 0.42, 0.55);
    glass += tint * rim * (found > 0.5 ? 0.75 : 0.5);
    float dim = mix(0.5, 1.0, found);
    vec2 w = (p - vec2(-0.4, 0.46)) * turn(0.55);
    float pane = smoothstep(0.24, 0.17, abs(w.x) * 1.0 + 0.09 * w.y) * smoothstep(0.13, 0.08, abs(w.y));
    pane *= smoothstep(0.0, 0.025, abs(w.x + 0.02));
    glass += vec3(1.0, 0.97, 0.9) * pane * 0.6 * dim;
    glass += vec3(1.0, 0.75, 0.42) * smoothstep(0.075, 0.02, length(p - vec2(0.5, -0.54))) * 0.6 * dim;
    glass += vec3(1.0, 0.82, 0.55) * smoothstep(0.1, 0.0, abs(r - 0.93)) * smoothstep(0.2, 0.9, dot(normalize(p + 1e-4), vec2(0.62, -0.78))) * 0.4 * dim;
    float a = mix(solid, 1.0, rim) * edge;
    result = vec4(glass * a, a) + result * (1.0 - a);
  } else if (vState.z > 0.0) {
    float halo = vState.z * exp(-(r - 1.0) * 5.5) * 0.75;
    halo *= smoothstep(1.6, 1.3, max(abs(p.x), abs(p.y)));
    result += vec4(mix(vBright.rgb, vec3(1.0, 0.9, 0.7), 0.3) * halo, 0.0) * (1.0 - result.a);
  }
  color = result * vState.y;
}`

/** uPart 0 is the liquid and the far rim, 1 the belly in front of it. */
export const POT_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vPixel;
out vec4 color;
uniform vec3 uPot;
uniform int uPart;
uniform float uTime;
uniform vec3 uBrewA;
uniform vec3 uBrewB;
uniform float uBoil;
uniform float uGold;
${NOISE}
void main() {
  vec2 p = (vPixel - uPot.xy) / uPot.z;
  p.y = -p.y;
  float t = uTime;
  vec2 mouth = p / vec2(1.0, 0.25);
  float m = length(mouth);
  vec4 result = vec4(0.0);
  if (uPart == 0) {
    float band = smoothstep(1.06, 1.045, m);
    vec3 iron = vec3(0.17, 0.15, 0.17) * (0.7 + 0.5 * noise(p * 9.0)) + vec3(0.75, 0.52, 0.25) * 0.3 * smoothstep(0.03, 0.0, abs(m - 1.02));
    vec3 c = iron;
    vec2 q = mouth + vec2(0.0, 0.2);
    float in_ = smoothstep(0.96, 0.93, m);
    if (m < 0.97) {
      float well = smoothstep(0.98, 0.9, length(q / vec2(0.95, 1.0)));
      float swirl = atan(q.y, q.x) + length(q) * 3.0 - t * (0.5 + uBoil * 3.0);
      float n = fbm(q * 2.6 + vec2(cos(swirl), sin(swirl)) * 0.7 + t * 0.15);
      vec3 brew = mix(uBrewB * 0.55, uBrewA, smoothstep(0.3, 0.72, n));
      vec2 b = q * (3.4 + uBoil) + vec2(0.0, 2.0);
      vec2 id = floor(b);
      float age = fract(t * (0.35 + uBoil * 0.8) + hash(id) * 7.0);
      float size = 0.36 * sin(age * 3.14159) * step(0.55 - uBoil * 0.4, hash(id + 3.0));
      vec2 off = fract(b) - 0.5 - 0.3 * (vec2(hash(id + 11.0), hash(id + 13.0)) - 0.5);
      size *= 0.55 + 0.45 * hash(id + 17.0);
      float d = length(off);
      brew += uBrewA * smoothstep(0.06, 0.0, abs(d - size)) * step(0.05, size) * 0.9;
      brew += vec3(1.0) * smoothstep(0.08, 0.0, length(off - vec2(-0.12, 0.14) * size * 2.0)) * step(0.1, size) * 0.6;
      brew *= 0.75 + uBoil * 0.7;
      vec3 wall = vec3(0.05, 0.045, 0.055) + uBrewA * 0.32 * smoothstep(-0.2, 1.0, q.y);
      c = mix(c, mix(wall, brew, well), in_);
    }
    result = vec4(c * band, band);
  } else {
    float y = (p.y + 0.52) / 0.82;
    float w = 1.13 * sqrt(max(0.0, 1.0 - y * y));
    w = p.y > -0.18 ? max(1.0, w) : w;
    float body = smoothstep(w, w - 0.018, abs(p.x)) * step(p.y, 0.0) * step(-1.36, p.y);
    body *= smoothstep(1.0, 1.03, m);
    float k = p.x / max(w, 0.01);
    float round_ = sqrt(max(0.0, 1.0 - k * k));
    float hammered = cell(p * 7.0).x;
    vec3 iron = vec3(0.15, 0.135, 0.155) * (0.3 + round_ * 0.85) * (0.72 + 0.45 * hammered);
    iron += vec3(1.0, 0.72, 0.4) * pow(max(0.0, 1.0 - abs(k + 0.55) * 2.6), 2.5) * 0.34;
    iron += vec3(0.5, 0.45, 0.9) * pow(max(0.0, 1.0 - abs(k - 0.8) * 5.0), 2.0) * 0.18;
    float belly = smoothstep(0.075, 0.06, abs(p.y + 0.5));
    float a = asin(clamp(k, -1.0, 1.0)) * 6.0;
    vec2 rune = vec2(fract(a) - 0.5, (p.y + 0.5) * 9.0);
    float id = floor(a);
    float kind = hash(vec2(id, 4.0));
    float mark = abs(rune.x + rune.y * (hash(vec2(id, 1.0)) - 0.5));
    if (kind < 0.35) mark = min(mark, abs(length(rune - vec2(0.0, 0.15)) - 0.2));
    else if (kind < 0.6) mark = min(mark, abs(abs(rune.x) + rune.y * 0.7 - 0.12));
    else if (kind < 0.8) mark = min(abs(abs(rune.x) - 0.2), abs(rune.y - rune.x));
    else mark = abs(length(rune) - 0.27 + 0.12 * sin(atan(rune.y, rune.x) * 3.0));
    mark = smoothstep(0.075, 0.03, mark) * step(abs(rune.x), 0.32) * step(abs(rune.y), 0.45);
    iron = mix(iron, iron * 0.55, belly);
    iron += uBrewA * mark * belly * (0.3 + uBoil * 1.7) * (0.75 + 0.25 * sin(t * 2.0 + id));
    float under = smoothstep(-0.75, -1.3, p.y);
    iron += vec3(1.0, 0.42, 0.12) * under * (0.42 + 0.14 * sin(t * 7.0) * sin(t * 3.1)) * round_;
    float lip = smoothstep(1.0, 1.03, m) * smoothstep(1.2, 1.17, m) * step(p.y, 0.02);
    vec3 brass = vec3(0.55, 0.38, 0.16) * (0.45 + 0.8 * round_) + vec3(1.0, 0.85, 0.5) * pow(max(0.0, 1.0 - abs(p.x + 0.5) * 3.0), 2.0) * 0.6;
    iron = mix(iron, brass, lip);
    float cover = max(body, lip * smoothstep(1.2, 1.17, m));
    float foot = 0.0;
    for (int i = -1; i <= 1; i++) {
      vec2 f = p - vec2(float(i) * 0.66, -1.32 + abs(float(i)) * 0.1);
      foot = max(foot, smoothstep(0.12, 0.1, length(f * vec2(1.0, 0.62))));
    }
    float gilt = dot(iron, vec3(0.4, 0.4, 0.2));
    iron = mix(iron, vec3(0.3, 0.16, 0.03) + vec3(1.0, 0.74, 0.28) * gilt * 2.1, uGold);
    vec3 c = mix(vec3(0.09, 0.08, 0.09) + vec3(0.5, 0.2, 0.06) * 0.35, iron, cover);
    float all_ = max(cover, foot * step(p.y, -0.9));
    result = vec4(c * all_, all_);
  }
  color = result;
}`

export const SPRITE_VERTEX = /* glsl */ `#version 300 es
in vec2 aCorner;
in vec4 aPlace;
in vec4 aTone;
in vec2 aKind;
uniform vec2 uSize;
out vec2 vAt;
flat out vec4 vTone;
flat out vec2 vKind;
void main() {
  vAt = aCorner * 2.0 - 1.0;
  float c = cos(aPlace.w), s = sin(aPlace.w);
  vec2 pixel = aPlace.xy + vec2(vAt.x * c - vAt.y * s, vAt.x * s + vAt.y * c) * aPlace.z;
  vec2 clip = pixel / uSize * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vTone = aTone;
  vKind = aKind;
}`

/** Kinds: 0 spark, 1 smoke, 2 shard, 3 ring, 4 candle. */
export const SPRITE_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vAt;
flat in vec4 vTone;
flat in vec2 vKind;
out vec4 color;
uniform float uTime;
${NOISE}
void main() {
  float r = length(vAt), kind = vKind.x;
  if (kind < 0.5) {
    float glow = exp(-r * r * 7.0) + 0.5 * exp(-r * r * 60.0);
    glow *= smoothstep(1.0, 0.7, r);
    color = vec4(vTone.rgb * glow * vTone.a, 0.0);
  } else if (kind < 1.5) {
    float puff = smoothstep(1.0, 0.1, r + 0.5 * (fbm(vAt * 1.8 + vKind.y * 30.0) - 0.4)) * vTone.a;
    color = vec4(vTone.rgb * puff, puff * 0.6);
  } else if (kind < 2.5) {
    float side = max(vAt.y - 0.9, abs(vAt.x) * (1.3 + vKind.y) - (vAt.y + 1.0) * 0.5);
    float in_ = smoothstep(0.03, -0.03, side);
    float edge = smoothstep(-0.22, 0.0, side) * in_;
    float a = in_ * vTone.a;
    vec3 glass = mix(vTone.rgb, vec3(1.0), 0.45) * (0.35 + 0.9 * edge) + 0.4 * smoothstep(0.1, 0.0, abs(vAt.x + vAt.y * 0.4));
    color = vec4(glass * a * 0.7, a * 0.45);
  } else if (kind < 3.5) {
    float line = exp(-pow((r - 0.82) * 11.0, 2.0));
    color = vec4(vTone.rgb * line * vTone.a, 0.0);
  } else {
    vec2 p = vec2(vAt.x, -vAt.y) * 1.0;
    float wax = smoothstep(0.17, 0.155, abs(p.x)) * step(p.y, -0.02) * step(-0.92, p.y);
    vec3 ivory = mix(vec3(0.95, 0.72, 0.42), vec3(0.52, 0.42, 0.34), smoothstep(0.0, -0.8, p.y));
    ivory *= 0.6 + 0.55 * sqrt(max(0.0, 1.0 - pow(p.x / 0.17, 2.0)));
    float sway = (noise(vec2(uTime * 2.4, vKind.y * 90.0)) - 0.5) * 0.14 * vTone.a;
    vec2 f = p - vec2(sway * (p.y + 0.1), 0.2);
    float flame = length(f * vec2(3.9 + f.y * 4.0, 1.75)) ;
    vec3 fire = mix(vec3(1.0, 0.55, 0.14), vec3(1.0, 0.95, 0.74), smoothstep(0.42, 0.1, flame));
    float lit = smoothstep(0.46, 0.34, flame);
    vec3 halo = vec3(1.0, 0.6, 0.25) * exp(-dot(f, f) * 5.0) * 0.32 * smoothstep(1.0, 0.75, r);
    color = vec4(ivory * wax, wax) * (1.0 - lit) + vec4(fire * lit, lit) + vec4(halo, 0.0);
  }
}`
