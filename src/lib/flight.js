import { skyAt, discAt } from './daylight.js';

// The flight: a dark model of a landscape, with light and shadow, drawn with WebGL.
// It starts out plain. Where the satellite has looked, it becomes a map: crops, water, trees, and in the
// city a made-up score per neighbourhood, from orange (low) to pale (high).

const T = 90; // size of a field or a city lot
const S0 = -2700; // the memory of what was seen runs over x, from S0 to S0 + S1
const S1 = 10600;
const NS = 512;
const R = (n) => {
  const q = Math.sin(n * 127.1 + 3.7) * 43758.5;
  return q - Math.floor(q);
};
const md = (n, m) => ((n % m) + m) % m;
const river = (z) => 1330 + 150 * Math.sin(z / 340);
const coast = (z) => 3990 + 70 * Math.sin(z / 210);
const island = (x, z) => Math.hypot((x - 4950) / 270, (z - 730) / 250);
// Radar change detection: a city block where the houses are gone
const cleared = (x, z) => x > 3690 && x < 3960 && z > 370 && z < 640;
const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// flat where the projects are, hills behind them
const hill = (x, z) =>
  smooth(2200, 3500, z) *
  (52 + 34 * Math.sin(x / 520 + 1) + 24 * Math.sin(x / 233 + z / 400) + 10 * Math.sin(x / 97 + z / 130)) *
  (1 - smooth(3500, 4100, x));
// the made-up neighbourhood scores, 0 to 1
const score = (x, z) =>
  Math.max(
    0,
    Math.min(
      1,
      0.5 + 0.34 * Math.sin(x / 210 + 0.6) * Math.cos(z / 260) + 0.24 * Math.sin(x / 120 + z / 170) + 0.1 * (R(x + z * 3) - 0.5),
    ),
  );

// kinds of surface, as the shader knows them
const GROUND = 0,
  WALL = 1,
  ROOF = 2,
  TREE = 3,
  CROP = 4,
  LOST = 5;
const FLOATS = 9;

function build() {
  const parts = { ground: [], things: [] };
  // position, place on the face and its size in metres, then normal + kind, and score + random number
  const vertex = (list, p, n, kind, uv, size, v, r) => list.push(...p, ...uv, ...size, n, kind, v, r);
  const face = (a, b, c, d, n, kind, v, r) => {
    const w = Math.hypot(...a.map((q, i) => q - b[i])) || Math.hypot(...c.map((q, i) => q - d[i])),
      h = Math.hypot(...a.map((q, i) => q - d[i])),
      uv = [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ],
      P = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) vertex(parts.things, P[i], n, kind, uv[i], [w, h], v, r);
  };
  for (let z = 60; z < 4200; z += z < 2200 ? 428 : 70)
    for (let x = -4600; x < 8600; x += z < 2200 ? 440 : 80) {
      const X = x + (z < 2200 ? 440 : 80),
        Z = z + (z < 2200 ? 428 : 70);
      for (const [q, w] of [
        [x, z],
        [X, z],
        [X, Z],
        [x, z],
        [X, Z],
        [x, Z],
      ]) {
        const y = hill(q, w),
          n = [y - hill(q + 9, w), 9, y - hill(q, w + 9)],
          l = Math.hypot(...n);
        vertex(
          parts.ground,
          [q, y, w],
          n.map((v) => v / l),
          GROUND,
          [0, 0],
          [1, 1],
          0,
          0,
        );
      }
    }
  const block = (x, z, w, d, h, r = 0) => {
    const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2],
      v = score(x, z),
      q = R(x * 1.3 + z),
      put = (a, b, c, e, n, kind) => face(a, b, c, e, n, kind, v, q);
    put([x0, 0, z0], [x1, 0, z0], [x1, h, z0], [x0, h, z0], [0, 0, -1], WALL);
    put([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [-1, 0, 0], WALL);
    put([x1, 0, z0], [x1, 0, z1], [x1, h, z1], [x1, h, z0], [1, 0, 0], WALL);
    if (r) {
      const l = Math.hypot(r, d / 2),
        up = d / 2 / l,
        out = r / l;
      put([x0, h, z0], [x1, h, z0], [x1, h + r, z], [x0, h + r, z], [0, up, -out], ROOF);
      put([x0, h, z1], [x1, h, z1], [x1, h + r, z], [x0, h + r, z], [0, up, out], ROOF);
      put([x0, h, z0], [x0, h, z1], [x0, h + r, z], [x0, h + r, z], [-1, 0, 0], WALL);
      put([x1, h, z0], [x1, h, z1], [x1, h + r, z], [x1, h + r, z], [1, 0, 0], WALL);
    } else put([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, 1, 0], ROOF);
  };
  const house = (x, z, s, b = 1) =>
    block(
      x,
      z,
      (46 + 22 * R(s)) * b,
      (38 + 16 * R(s + 1)) * b,
      (15 + 8 * R(s + 2)) * b,
      R(s + 4) < 0.3 ? 0 : (7 + 6 * R(s + 3)) * b,
    );
  // crowns: low, uneven domes that grow together, without a trunk to be seen from up here
  const tree = (x, z, s, size = 13 + 14 * R(s)) => {
    const rows = z > 1100 ? 3 : 5,
      cols = z > 1100 ? 8 : 14;
    const P = (i, j) => {
      const a = ((j % cols) / cols) * 6.2832,
        e = -0.35 + (i / rows) * (Math.PI / 2 + 0.35),
        k = size * (1 + 0.16 * Math.sin(a * 3 + s) * Math.cos(e) + 0.1 * Math.sin(a * 5 + s * 3 + i * 1.7)),
        n = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)];
      return [[x + n[0] * k, size * 0.75 + n[1] * k * 0.95, z + n[2] * k], n];
    };
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++)
        for (const [a, b] of [
          [i, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i, j],
          [i + 1, j + 1],
          [i + 1, j],
        ]) {
          const [p, n] = P(a, b);
          vertex(parts.things, p, n, TREE, [0, 0], [0, 0], R(s + 9), R(s + 5));
        }
  };
  // a row of plants, as one long ridge away from the viewer
  const ridge = (x, z0, z1, h, w, v) => {
    const n = Math.hypot(h, w / 2);
    for (let z = z0; z < z1; z += 45) {
      const e = Math.min(z1, z + 45),
        k = R(x + z),
        tone = R(x * 0.7);
      for (const s of [-1, 1])
        face(
          [x + (s * w) / 2, 0, z],
          [x + (s * w) / 2, 0, e],
          [x, h * (0.85 + 0.3 * R(x + e)), e],
          [x, h * (0.85 + 0.3 * k), z],
          [(s * h) / n, w / 2 / n, 0],
          CROP,
          v,
          tone,
        );
    }
    face([x - w / 2, 0, z0], [x + w / 2, 0, z0], [x, h, z0], [x, h, z0], [0, 0.7, -0.7], CROP, v, R(x * 0.7));
  };
  /* fields: six lots wide, seven deep, with a track around each */
  for (let i = -8; i < 2; i++)
    for (let j = 0; j < 4; j++) {
      const x0 = i * 540 - 90,
        z0 = 100 + j * 630,
        k = md(i * 2 + j * 3, 5),
        h = [5, 12, 6, 15, 5][k];
      for (let x = x0 + 12; x < x0 + 440; x += 18) {
        if (x > 885) continue;
        // the orchard has a place of its own
        const cut = x > 140 && x < 395 && j === 0;
        ridge(x, cut ? 610 : z0 + 8, Math.min(2190, z0 + 532), h, 13, [0.5, 0.2, 0.62, 0.95, 0.4][k]);
      }
    }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) tree(170 + i * 62, 275 + j * 72, i * 5 + j, 23);
  for (let x = 4750; x < 5160; x += 17) {
    const half = 250 * Math.sqrt(Math.max(0, 0.6 - ((x - 4950) / 270) ** 2));
    if (half > 20) ridge(x, 730 - half, 730 + half, 22, 13, 0.3);
  }
  /* villages along the river, and a market town */
  const taken = [];
  const free = (x, z, r) => !taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r) && taken.push([x, z, r]);
  [
    [470, 360],
    [455, 985],
    [850, 300],
  ].forEach((p, i) => free(...p, 30) && house(p[0], p[1], i * 9, 1.15));
  for (let i = 0; i < 90; i++) {
    const x = 930 + R(i) * 820,
      z = 130 + R(i + 50) * 1700;
    if (Math.abs(x - river(z)) > 150 && free(x, z, 34)) house(x, z, i * 11);
  }
  for (let i = 0; i < 8; i++) {
    const x = 2145 + (i % 4) * 48,
      z = 440 + Math.floor(i / 4) * 80;
    if (free(x, z, 20)) block(x, z, 34, 26, 13);
  }
  for (let i = 0; i < 150; i++) {
    const a = R(i + 300) * 6.28,
      r = 170 + R(i + 400) * 680,
      x = 2220 + Math.cos(a) * r * 0.72,
      z = 560 + Math.sin(a) * r;
    if (z > 125 && x < 2650 && x > 1780 && Math.hypot(x - 2220, z - 480) > 130 && free(x, z, 33)) house(x, z, i * 13);
  }
  for (let i = 0; i < 420; i++) {
    const x = 900 + R(i + 9) * 1750,
      z = 120 + R(i + 80) * 2050,
      size = 11 + 15 * R(i);
    // trees stand in groups
    if (Math.sin(x / 130 + 2) * Math.cos(z / 170) + R(i + 7) * 0.7 < 0.3) continue;
    if (Math.abs(x - river(z)) > 100 && Math.hypot(x - 2220, z - 480) > 150 && free(x, z, size * 0.55)) tree(x, z, i, size);
  }
  /* the city */
  for (let i = 30; i < 45; i++)
    for (let j = 0; j < 23; j++) {
      if (i % 4 === 1 || j % 4 === 2) continue;
      const x = i * T - 45,
        z = 145 + j * T,
        u = R(i * 3 + j * 17);
      if (x < 2700 || x > coast(z) - 70) continue;
      if (cleared(x, z)) {
        for (const [a, b] of [
          [-21, -20],
          [21, -20],
          [-21, 21],
          [21, 21],
        ])
          face(
            [x + a - 16, 0.6, z + b - 14],
            [x + a + 16, 0.6, z + b - 14],
            [x + a + 16, 0.6, z + b + 14],
            [x + a - 16, 0.6, z + b + 14],
            [0, 1, 0],
            LOST,
            0,
            0,
          );
        continue;
      }
      const mid = Math.exp(-(((x - 3420) / 330) ** 2 + ((z - 980) / 420) ** 2));
      if (u < 0.12) {
        for (const [a, b] of [
          [-22, -8],
          [6, 18],
          [24, -14],
          [-6, -28],
        ])
          tree(x + a, z + b, i + j * a, 12 + 5 * R(a + i));
      } else if (mid > 0.3) {
        // a base with a taller part on top, in different proportions
        const h = 50 + mid * 230 * (0.4 + 0.8 * R(i * 5 + j)),
          w = 44 + 26 * u,
          d = 44 + 24 * R(u * 9);
        if (R(i + j * 3) < 0.55) block(x, z, 76, 76, 14 + 12 * u);
        block(x, z, w, d, h);
        if (h > 150) block(x, z, w * 0.55, d * 0.55, h + 16);
      } else
        for (const [a, b] of [
          [-21, -20],
          [22, -19],
          [-20, 22],
          [22, 21],
        ])
          if (R(i * 9 + j * 5 + a + b * 3) < 0.88) house(x + a, z + b, i * 5 + j + a * b, 0.62);
          else tree(x + a, z + b, i + j * 3, 12);
    }
  return parts;
}

// Shared by both programs: from the landscape to the window
const VIEW = `#version 300 es
precision highp float;
uniform vec3 cam; uniform vec4 lens; uniform vec3 sun; uniform float shade;
in vec3 at; in vec4 face; in vec4 way; in vec2 say;
out vec3 w; out vec4 f; out vec3 n; flat out float kind; out vec2 s; out float D;
void main() {
  w = at; f = face; n = way.xyz; kind = floor(way.w * 127. + .5); s = say;
  if (shade > 0.) { w.xz -= sun.xz / sun.y * at.y; w.y = .4; }
  D = w.z - cam.z;
  float k = lens.x;
  float X = lens.z * .5 * D + (w.x - cam.x) * k, Y = lens.y * D + (cam.y - w.y) * k;
  gl_Position = vec4(X / lens.z * 2. - D, D - Y / lens.w * 2., D - 120., D);
  if (shade > 0.) gl_Position.z -= .02 * D;
}`;
const PAINT = `#version 300 es
precision highp float;
uniform vec3 cam, sun, sunlight, sky, hor; uniform float shade, xb, bw, time, wet, lights, rings, day; uniform sampler2D seen;
in vec3 w; in vec4 f; in vec3 n; flat in float kind; in vec2 s; in float D; out vec4 ink;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float line(float v, float width) { float a = fwidth(v); return smoothstep(width + a, width, abs(v)) * min(1., width * 2.4 / a); }
float band(float v, float a, float b) { float q = fwidth(v) + .5; return smoothstep(a - q, a + q, v) * smoothstep(b + q, b - q, v); }
vec3 ramp(float v) { return v < .5 ? mix(vec3(.86, .36, .16), vec3(.93, .63, .38), v * 2.) : mix(vec3(.93, .63, .38), vec3(.90, .90, .86), v * 2. - 1.); }
void main() {
  float fog = smoothstep(700., 4000., D) * .86;
  if (shade > 0.) { ink = vec4(mix(vec3(0., .01, .03), vec3(.10, .16, .27), day), shade * (1. - fog)); return; }
  float lane = w.x - (w.z - 560.) * .12, m = texture(seen, vec2((lane - (${S0}.)) / ${S1}., .5)).r;
  vec3 N = normalize(n), plain = vec3(.21, .25, .32), col = plain, glow = vec3(0.);
  float edge = 0.;
  if (kind == ${GROUND}.) {
    plain = vec3(.115, .145, .20); col = vec3(.12, .17, .165);
    float cx = mod(w.x + 90., 360.), cz = mod(w.z - 100., 360.);
    float city = smoothstep(2676., 2684., w.x) * smoothstep(2190., 2170., w.z);
    float street = max(band(cx, 90., 180.), band(cz, 180., 270.)) * city;
    float farm = smoothstep(896., 892., w.x) * smoothstep(2210., 2190., w.z);
    float track = max(band(mod(w.x + 90., 540.), 455., 535.), band(mod(w.z - 100., 630.), 545., 625.)) * farm;
    col = mix(col, vec3(.20, .165, .14), farm); col = mix(col, vec3(.15, .18, .24), city);
    plain = mix(plain, vec3(.17, .205, .27), street + track * .7);
    col = mix(col, vec3(.24, .275, .34), street); col = mix(col, vec3(.40, .35, .28), track);
    edge = max(line(cx - 135., .8), line(cz - 225., .8)) * city * .5;
    float square_ = smoothstep(128., 125., distance(w.xz, vec2(2220., 480.)));
    plain = mix(plain, vec3(.2, .24, .31), square_); col = mix(col, vec3(.42, .36, .29), square_);
    if (w.y > 2.) edge = line(mod(w.y + 5., 10.) - 5., .18) * .55;
    float e = abs(w.x - 1330. - 150. * sin(w.z / 340.)), sea = w.x - 3990. - 70. * sin(w.z / 210.);
    float isle = length(vec2((w.x - 4950.) / 270., (w.z - 730.) / 250.));
    float river_ = smoothstep(2400., 2000., w.z);
    float water = max(smoothstep(wet + 1.5, wet - 1.5, e) * river_, smoothstep(-1.5, 1.5, sea) * smoothstep(1., 1.01, isle));
    // lines where the water stands, like depths on a chart
    float shore = max(line(e - wet, 1.2) * river_, max(line(sea, 1.4) * step(1., isle), line((isle - 1.) * 260., 1.4)));
    float depth = max(line(e - wet + 26., .5) * step(e, wet) * river_, max(line(sea - 46., .6), max(line(sea - 120., .6), line((isle - 1.17) * 260., .6))) * step(1., isle) * step(0., sea));
    vec3 v = vec3(w.xz * .02, time * .5);
    N = normalize(N + water * vec3(sin(v.x * 2.1 + v.z) + sin(v.y * 3. - v.z * 1.3 + v.x), 0., cos(v.y * 2.3 + v.z)) * .03);
    plain = mix(plain, vec3(.075, .115, .18), water); col = mix(col, mix(vec3(.065, .19, .32), vec3(-.02, .10, .20), day), water);
    edge = max(edge * (1. - water), max(shore * .9, depth * .35));
    float r = distance(w.xz, vec2(4480., 520.));
    edge = max(edge, rings * water * line(mod(r - time * 42., 110.) - 55., 1.1) * smoothstep(440., 60., r));
    // light on the water, under the sun or the moon
    vec3 eye = normalize(vec3(cam.x - w.x, cam.y, cam.z - w.z)), half_ = normalize(eye + sun);
    glow += water * sunlight * pow(max(0., dot(N, half_)), 90.) * .45;
  } else if (kind == ${TREE}.) {
    plain = vec3(.17, .21, .27) * (.8 + .4 * s.y); col = mix(vec3(.20, .33, .25), vec3(.36, .46, .29), s.x) * (.85 + .3 * s.y);
  } else if (kind == ${CROP}.) {
    plain = vec3(.17, .205, .265) * (.85 + .3 * s.y);
    col = mix(mix(vec3(.34, .46, .24), vec3(.36, .29, .22), smoothstep(.3, .5, s.x) * smoothstep(.8, .6, s.x)), vec3(.76, .60, .30), smoothstep(.8, .95, s.x)) * (.85 + .3 * s.y);
  } else if (kind == ${LOST}.) {
    float d = min(min(f.x, f.z - f.x), min(f.y, f.w - f.y)), a = fwidth(d);
    float o = smoothstep(1.5 + a, 1.5, d);
    ink = vec4(mix(mix(vec3(.6, .65, .72), vec3(1., .40, .26), m), hor, fog), max(o, .10)); return;
  } else {
    col = ramp(s.x) * (kind == ${WALL}. ? mix(.62, .84, day) : .92); plain = vec3(.30, .345, .42) * (.88 + .24 * s.y);
    vec2 d = min(f.xy, f.zw - f.xy), a = fwidth(f.xy);
    edge = max(smoothstep(.5 + a.x, .5, d.x) * min(1., 1.3 / a.x), smoothstep(.5 + a.y, .5, d.y) * min(1., 1.3 / a.y)) * .55;
    if (kind == ${WALL}. && f.w > 40.) {
      // floors and windows
      vec2 g = vec2(f.x / 6.5, f.y / 9.), o = fract(g), q = fwidth(g);
      float pane = smoothstep(.2, .2 + q.x, o.x) * smoothstep(.86, .86 - q.x, o.x) * smoothstep(.25, .25 + q.y, o.y) * smoothstep(.8, .8 - q.y, o.y);
      pane = mix(pane, .36, smoothstep(.35, .9, max(q.x, q.y)));
      float on = step(.62, h(floor(g) + floor(s.y * 97.) + n.xz * 7.));
      plain *= 1. - .35 * pane; col *= 1. - mix(.4, .25, day) * pane;
      glow += pane * on * lights * vec3(1., .80, .50) * mix(.5, .75, m);
    }
  }
  // by day the plain model is nearly white, and the map is printed in lighter ink
  plain = mix(plain, .62 + plain * vec3(.86, .82, .76), day);
  float lift = kind == 0. ? .50 : kind == 3. ? .13 : kind == 4. ? .20 : .04;
  col = mix(col, lift + col * 1.05, day);
  float sunny = max(0., dot(N, sun));
  vec3 q = mix(plain, col, m) * (sky * (.75 + .25 * N.y) + sunlight * sunny * 1.15);
  q += (1. - day) * edge * mix(vec3(.30, .36, .45), mix(vec3(.5, .56, .64), col, .4), m) * (.4 + .6 * length(sky));
  q = mix(q, mix(vec3(.36, .43, .53), q * .55, m * .6), day * edge * .8);
  float under = smoothstep(bw, bw - 4., abs(lane - xb));
  q *= 1. + under * mix(.30, .07, day); q += under * .012 + glow;
  ink = vec4(mix(q, hor, fog), 1.);
}`;
const SKY_V = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, .9999, 1.); }`;
const SKY_F = `#version 300 es
precision highp float; out vec4 ink; uniform vec4 lens; uniform float px, stars, edge, words; uniform vec3 top, hor, disc, glow;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, lens.w * px - gl_FragCoord.y) / px;
  // the sky stays deep behind the words, so they can be read at any hour
  float t = p.y < words ? .16 * p.y / words : .16 + .84 * pow(clamp((p.y - words) / (edge - words), 0., 1.), 1.5);
  vec3 q = mix(top, hor, t);
  vec2 cell = floor(p / 34.), o = fract(p / 34.) - vec2(.2) - .6 * vec2(h(cell), h(cell + 7.));
  if (h(cell + 3.) > .72) q += stars * .75 * h(cell + 5.) * smoothstep(.034, .012, length(o));
  float d = distance(p, disc.xy);
  q += glow * .22 * exp(-d / (disc.z * 5.));
  q = mix(q, glow, smoothstep(disc.z + .7, disc.z - .7, d));
  ink = vec4(q, 1.);
}`;

function painter(cv) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, stencil: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const pack = (list) => {
    // each vertex is 7 numbers, a normal, kind, score, random number
    const n = list.length / 11,
      f = new Float32Array(n * FLOATS),
      b = new Int8Array(f.buffer),
      u = new Uint8Array(f.buffer);
    for (let i = 0; i < n; i++) {
      for (let q = 0; q < 7; q++) f[i * FLOATS + q] = list[i * 11 + q];
      const at = i * FLOATS * 4 + 28,
        way = list[i * 11 + 7];
      for (let q = 0; q < 3; q++) b[at + q] = Math.round(way[q] * 127);
      b[at + 3] = list[i * 11 + 8];
      u[at + 4] = list[i * 11 + 9] * 255;
      u[at + 5] = list[i * 11 + 10] * 255;
    }
    return { f, n };
  };
  const parts = build(),
    G = pack(parts.ground),
    O = pack(parts.things);
  const seen = new Uint8Array(NS * 4);
  let A, tex;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0; i--;) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };
  const shape = (p, data, fields, stride) => {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [name, size, type, norm, offset] of fields) {
      const at = gl.getAttribLocation(p, name);
      if (at < 0) continue;
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, type, norm, stride, offset);
    }
    return v;
  };
  const setup = () => {
    const sky = program(SKY_V, SKY_F),
      land = program(VIEW, PAINT),
      fields = [
        ['at', 3, gl.FLOAT, false, 0],
        ['face', 4, gl.FLOAT, false, 12],
        ['way', 4, gl.BYTE, true, 28],
        ['say', 2, gl.UNSIGNED_BYTE, true, 32],
      ];
    A = {
      sky,
      land,
      dome: shape(sky.p, new Float32Array([-1, -1, 3, -1, -1, 3]), [['at', 2, gl.FLOAT, false, 0]], 0),
      ground: shape(land.p, G.f, fields, FLOATS * 4),
      things: shape(land.p, O.f, fields, FLOATS * 4),
    };
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
    gl.depthFunc(gl.LEQUAL);
  };
  setup();
  // phones take the graphics memory back when the page is in the background
  cv.addEventListener('webglcontextlost', (e) => e.preventDefault());
  cv.addEventListener('webglcontextrestored', setup);
  const use = (q, values) => {
    gl.useProgram(q.p);
    for (const [k, v] of Object.entries(values))
      if (q.u[k])
        Array.isArray(v)
          ? gl[`uniform${v.length}fv`](q.u[k], v)
          : k === 'seen'
            ? gl.uniform1i(q.u[k], v)
            : gl.uniform1f(q.u[k], v);
  };
  return (values, memory) => {
    if (gl.isContextLost()) return;
    for (let i = 0; i < NS; i++) seen[i * 4] = memory[i] * 255;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NS, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, seen);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    use(A.sky, values);
    gl.bindVertexArray(A.dome);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    use(A.land, { ...values, shade: 0 });
    gl.bindVertexArray(A.ground);
    gl.drawArrays(gl.TRIANGLES, 0, G.n);
    // shadows: everything pressed flat on the ground, each pixel darkened once
    gl.bindVertexArray(A.things);
    gl.uniform1f(A.land.u.shade, values.dark);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.EQUAL, 0, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, O.n);
    gl.depthMask(true);
    gl.disable(gl.STENCIL_TEST);
    gl.uniform1f(A.land.u.shade, 0);
    gl.drawArrays(gl.TRIANGLES, 0, O.n);
  };
}

export function createFlight(cv, sat) {
  // camera poses: the hello view sits high and far back, the others hover over one stop
  const POSE = [
    [2500, 430, -620],
    [430, 290, -300],
    [1330, 290, -300],
    [2260, 290, -300],
    [3380, 330, -380],
    [3790, 300, -330],
    [4600, 290, -300],
  ];
  const S = {
    p: 0, // where the page is scrolled to, in stops
    q: null, // where the camera is: follows p like a weight on a spring
    v: 0,
    hop: null, // a flight straight to one stop, after a click on its name
    bases: [0], // bottom of each stop's text, in pixels
    pose: [...POSE[0]],
    xb: 2100,
    mouse: null,
    mt: -9,
    t: 0,
    last: 0,
    hz: 0.5,
    base: 0,
    sat: 0.1,
    on: false,
    onframe: null,
    onmove: null,
    hour: 0,
    slow: 16,
    scale: 1,
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const memory = Float32Array.from({ length: NS }, (_, i) => (S0 + (i * S1) / NS < 2250 ? 1 : 0));
  const paint = painter(cv);
  const craft = sat.querySelector('.craft'),
    beam = sat.querySelector('.beam'),
    rim = sat.querySelector('.rim');
  function frame(now) {
    if (!S.on) return;
    cancelAnimationFrame(S.id);
    S.id = requestAnimationFrame(frame);
    const box = cv.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) {
      S.last = now;
      return;
    }
    const W = Math.round(box.width),
      H = Math.round(box.height);
    if (!W || !H) return;
    // draw with fewer pixels when this computer cannot keep up
    const gap = now - (S.last || now);
    if (S.t > 2 && gap > 0 && gap < 200) S.slow += (gap - S.slow) * 0.04;
    if (S.slow > 23 && S.scale > 0.6) {
      S.scale *= 0.85;
      S.slow = 16;
    }
    const dpr = Math.min(2, devicePixelRatio || 1) * S.scale;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const still = calm.matches,
      dt = Math.max(0, Math.min(0.05, gap / 1000));
    S.last = now;
    if (!still) S.t += dt;
    const t = S.t,
      M = skyAt(S.hour),
      disc = discAt(S.hour);
    // A critically damped spring: speed never jumps, so single wheel clicks melt into one movement
    if (S.q === null || still) S.q = S.p;
    else {
      const w = 5.5,
        d = S.q - S.p,
        dt = Math.max(0, Math.min(0.25, gap / 1000)), // real time, so slow computers arrive on time too
        k = (S.v + w * d) * dt,
        fade = Math.exp(-w * dt);
      S.v = (S.v - w * k) * fade;
      S.q = Math.max(0, Math.min(POSE.length - 1, S.p + (d + k) * fade));
    }
    // During a hop, S.q is already at the new stop. What is left of the way there fades out.
    const hop = S.hop;
    let rest = 0;
    if (hop) {
      hop.t += Math.max(0, Math.min(0.25, gap / 1000)) / hop.time;
      const h = Math.min(1, hop.t);
      rest = 1 - h * h * h * (h * (h * 6 - 15) + 10);
      if (h === 1 || still) S.hop = null;
    }
    if (S.onmove && (!hop || hop.t > 0.45)) S.onmove(S.q);
    const i0 = Math.min(POSE.length - 2, Math.floor(S.q)),
      u = Math.min(1, Math.max(0, (S.q - i0 - 0.1) / 0.8)),
      e = u * u * (3 - 2 * u);
    // text heights blend with the same movement, so horizon, satellite and camera travel together
    S.base = (S.bases[i0] ?? 0) + ((S.bases[i0 + 1] ?? 0) - (S.bases[i0] ?? 0)) * e;
    for (let i = 0; i < 3; i++) {
      const lift = i === 1 ? Math.sin(Math.PI * e) * 70 : 0;
      S.pose[i] = POSE[i0][i] + (POSE[i0 + 1][i] - POSE[i0][i]) * e + lift;
    }
    S.flood = Math.max(0, 1 - Math.abs(S.q - 2));
    if (hop) {
      hop.way ??= [...S.pose, S.base, S.flood].map((v, i) => hop.from[i] - v);
      for (let i = 0; i < 3; i++) S.pose[i] += hop.way[i] * rest;
      S.pose[1] += Math.sin(Math.PI * rest) * Math.min(150, Math.abs(hop.way[0]) * 0.07);
      S.base += hop.way[3] * rest;
      S.flood += hop.way[4] * rest;
    }
    const cx = S.pose[0] + (still ? 0 : Math.sin(t * 0.16) * 45),
      ch = S.pose[1],
      cz = S.pose[2],
      flood = S.flood;
    // the horizon sits just below the text (S.base, in pixels), so greeting, satellite and ground all fit
    S.hz = Math.max(H * 0.4, Math.min(H * 0.66, S.base + Math.max(56, H * 0.1)));
    const far = 1700,
      reach = 1 / (100 - cz) - 0.8 / (far - cz),
      F = Math.max(620, W * 0.62, (((H - S.hz) / ch) * 1.05) / reach),
      hz = S.hz - ((ch * F) / (far - cz)) * 0.8,
      sc = (z) => F / (z - cz),
      PX = (x, z) => W / 2 + (x - cx) * sc(z),
      PY = (y, z) => hz + (ch - y) * sc(z),
      edge = PY(0, far + 700);
    const half = W / 2 / sc(560);
    S.xb +=
      ((t - S.mt < 3.5 && S.mouse != null ? cx + (S.mouse - W / 2) / sc(560) : cx + Math.sin(t * 0.42 - 0.9) * half * 0.9) -
        S.xb) *
      (1 - Math.exp(-dt * 3));
    // the whole satellite stays in the picture
    const room = half - 60 / sc(560);
    S.xb = Math.max(cx - room, Math.min(cx + room, S.xb));
    const bw = Math.min(150, half * 0.32),
      lean = (z) => S.xb + (z - 560) * 0.12;
    for (let i = 0; i < NS; i++) {
      const x = S0 + (i * S1) / NS;
      if (still) memory[i] = 1;
      else if (Math.abs(x - S.xb) < bw) memory[i] = Math.min(1, memory[i] + dt * 5);
      else memory[i] = Math.max(0, memory[i] - dt / 16);
    }
    const unit = (c) => c.map((v) => v / 255);
    const dr = Math.min(17, 9 + W * 0.006);
    const wet = 70 + flood * 170 * Math.max(0, Math.sin(t * 0.7)) + (1 - flood) * 14 * Math.sin(t * 0.5);
    // light comes from the right, a little behind the scene; low in the morning and evening, so shadows get long
    const el = 0.3 + 0.75 * disc.up,
      sun = [Math.cos(el) * 0.86, Math.sin(el), Math.cos(el) * 0.51],
      low = 1 - Math.min(1, disc.up * 1.7),
      glare = M.day ? 0.5 : 1.5,
      sunlight = disc.sun ? [glare, glare * (0.96 - 0.3 * low), glare * (0.88 - 0.55 * low)] : [0.62, 0.74, 0.95];
    paint?.(
      {
        cam: [cx, ch, cz],
        lens: [F, hz, W, H],
        seen: 0,
        xb: S.xb,
        bw,
        time: t,
        wet,
        rings: S.q > 5.3 ? 1 : 0,
        sun,
        sunlight,
        day: M.day,
        dark: M.day ? 0.36 : disc.sun ? 0.62 : 0.5,
        lights: M.lights,
        sky: unit(M.top).map((v, i) => (M.day ? 0.47 + v * 0.32 : 0.34 + v * 1.1 + unit(M.hor)[i] * 0.55)),
        px: dpr,
        hor: unit(M.hor),
        top: unit(M.top),
        stars: M.stars,
        edge,
        words: S.base,
        // the sun or moon, on wide screens past the end of the sentence, on narrow ones under it
        disc: [W * (0.75 + 0.18 * disc.x), edge - 8 - (edge - S.base - (W > 800 ? 8 : dr + 14)) * disc.up, dr],
        glow: M.day ? [1, 0.98, 0.9] : disc.sun ? [1, 0.72, 0.45] : [0.86, 0.89, 0.93],
      },
      memory,
    );
    S.sat = S.base + Math.max(20, (edge - S.base) * 0.3);
    /* the satellite, and the strip it is scanning */
    const X = (S.satx = PX(S.xb, 560)),
      Y = S.sat + (still ? 0 : Math.sin(t * 0.8) * 3),
      f = (v) => v.toFixed(1),
      at = (s, z) => `${f(PX(lean(z) + s * bw, z))} ${f(PY(0, z))}`;
    craft.setAttribute('transform', `translate(${f(X)} ${f(Y)}) rotate(-14)`);
    beam.setAttribute('d', `M${f(X)} ${f(Y + 8)}L${at(1, 110)}L${at(-1, 110)}z`);
    rim.setAttribute('d', `M${at(-1, 110)}L${f(X)} ${f(Y + 8)}L${at(1, 110)}`);
    if (S.onframe) S.onframe((x, y, z) => [PX(x, z), PY(y, z), W, H]);
  }
  return {
    S,
    frame,
    start() {
      if (S.on) return;
      S.on = true;
      S.id = requestAnimationFrame(frame);
    },
    stop() {
      S.on = false;
      cancelAnimationFrame(S.id);
    },
    // straight from where the camera is now to a stop, without passing the ones in between
    hop(stop) {
      if (S.q === null) return;
      S.hop = { t: 0, from: [...S.pose, S.base, S.flood ?? 0], time: 1.2 + 0.25 * Math.min(4, Math.abs(stop - S.q)) };
      S.p = S.q = stop;
      S.v = 0;
    },
    steer(px) {
      S.mouse = px;
      S.mt = S.t;
    },
  };
}
