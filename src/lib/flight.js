import { skyAt, discAt } from './daylight.js';

// The flight: a landscape drawn as the points of a laser scan, with WebGL.
// Points start out grey, as they come from the scanner. Where the satellite has looked they are sorted into
// buildings, trees, crops, water and roads, and get the colour of their class.

const T = 90; // size of a field or a city lot
const S0 = -2700; // the memory of what was seen runs over x, from S0 to S0 + S1
const S1 = 10600;
const NS = 512;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const CLASS = Object.fromEntries(
  Object.entries({
    building: '#f0935a',
    tree: '#93b86f',
    grass: '#5f8468',
    crop: '#c3cf7a',
    gold: '#dcb866',
    soil: '#8d7565',
    water: '#62aee2',
    sand: '#c9bb9b',
    lot: '#6f7f97',
    road: '#d5dde8',
    lost: '#ff6b4a',
  }).map(([k, v]) => [k, rgb(v)]),
);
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
  smooth(2000, 3500, z) *
  (50 + 34 * Math.sin(x / 520 + 1) + 24 * Math.sin(x / 233 + z / 400) + 10 * Math.sin(x / 97 + z / 130)) *
  (1 - smooth(3500, 4100, x));

// what covers the ground at a place: class, and distance to the river (0 = always water)
function cover(x, z, u) {
  const i = Math.floor((x + 90) / T),
    j = Math.floor((z - 100) / T);
  if (x > coast(z)) {
    const d = island(x, z);
    if (d < 1) return [d < 0.8 ? 'soil' : 'sand', 1e4];
    return x - coast(z) < 60 ? ['sand', 1e4] : ['water', 0];
  }
  if (z > 2150 && x < 2680) return ['grass', 1e4];
  if (z > 2400) return ['grass', 1e4];
  if (cleared(x, z)) return [u < 0.5 ? 'sand' : 'soil', 1e4];
  if (x > 2680) return [i % 4 === 1 || j % 4 === 2 ? 'road' : R(i * 7 + j * 31) < 0.13 ? 'grass' : 'lot', 1e4];
  if (x > 1780) return [Math.hypot(x - 2220, z - 480) < 125 ? 'sand' : 'grass', 1e4];
  if (x > 900) return ['grass', Math.abs(x - river(z))];
  const track = md(i, 6) === 5 || md(j, 7) === 6;
  return [track ? 'sand' : ['soil', 'crop', 'soil', 'gold', 'soil'][md(Math.floor(i / 6) * 2 + Math.floor(j / 7) * 3, 5)], 1e4];
}

function build(dense) {
  const pts = [], // x, y, z, distance to river, colour, random number
    tri = []; // x, y, z, light, colour
  let n = 1;
  const rand = () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
  const point = (x, y, z, c, e = 1e4) => pts.push(x, y, z, e, ...CLASS[c], rand() * 255);
  const quad = (a, b, c, d, light, col) => {
    for (const p of [a, b, c, a, c, d]) tri.push(...p, light, ...CLASS[col], 255);
  };
  /* ground, in scan lines that keep the same distance on screen */
  for (let D = 390, row = 0; D < 4300; D *= 1.0115, row++) {
    const z = D - 290,
      dx = D * 0.0072 * dense;
    for (let x = -1100 - D * 0.75; x < 5100 + D * 0.75; x += dx) {
      const px = x + (rand() - 0.5) * dx * 0.7,
        pz = z + (rand() - 0.5) * D * 0.008;
      const [c, e] = cover(px, pz, rand());
      if (c === 'lot' && rand() < 0.35) continue;
      point(px, hill(px, pz) + (c === 'grass' ? rand() * 5 : 0), pz, c, e);
    }
  }
  /* the ground itself, plain, so that hills hide what is behind them */
  for (let z = 60; z < 4100; z += z < 1500 ? 480 : 90)
    for (let x = -4600; x < 8600; x += z < 1500 ? 440 : 110) {
      const X = x + (z < 1500 ? 440 : 110),
        Z = z + (z < 1500 ? 480 : 90);
      quad([x, hill(x, z), z], [X, hill(X, z), z], [X, hill(X, Z), Z], [x, hill(x, Z), Z], 0, 'grass');
    }
  const many = (z, k) => Math.max(4, Math.round((k / dense) * Math.min(1.5, 950 / (z + 300))));
  const edge = (a, b, k, c) => {
    for (let i = 0; i < k; i++) {
      const t = rand();
      point(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, c);
    }
  };
  const face = (a, b, d, k, c) => {
    for (let i = 0; i < k; i++) {
      const u = rand(),
        v = rand();
      point(...[0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * u + (d[q] - a[q]) * v), c);
    }
  };
  const block = (x, z, w, d, h, r, c = 'building') => {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2,
      y = hill(x, z);
    const P = (a, b, e) => [a, y + b, e];
    const k = many(z, 1);
    const big = Math.max(1, h / 55);
    quad(P(x0, 0, z0), P(x1, 0, z0), P(x1, h, z0), P(x0, h, z0), 0.5, c);
    quad(P(x0, 0, z0), P(x0, 0, z1), P(x0, h, z1), P(x0, h, z0), 0.2, c);
    quad(P(x1, 0, z0), P(x1, 0, z1), P(x1, h, z1), P(x1, h, z0), 0.25, c);
    face(P(x0, 0, z0), P(x1, 0, z0), P(x0, h, z0), many(z, 44 * big), c);
    face(P(x0, 0, z0), P(x0, 0, z1), P(x0, h, z0), many(z, 24 * big), c);
    face(P(x1, 0, z0), P(x1, 0, z1), P(x1, h, z0), many(z, 14 * big), c);
    if (r) {
      // a pitched roof, ridge along x
      const a = P(x0, h + r, z),
        b = P(x1, h + r, z);
      quad(P(x0, h, z0), P(x1, h, z0), b, a, 1, c);
      quad(P(x0, h, z1), P(x1, h, z1), b, a, 0.7, c);
      for (const [q, s] of [
        [x0, 0.2],
        [x1, 0.25],
      ]) {
        const t = P(q, h + r, z);
        quad(P(q, h, z0), P(q, h, z1), t, t, s, c);
      }
      face(P(x0, h, z0), P(x1, h, z0), a, many(z, 150), c);
      edge(a, b, many(z, 34), c);
      edge(P(x0, h, z0), P(x1, h, z0), many(z, 30), c);
      for (const q of [x0, x1]) edge(P(q, h, z0), P(q, h + r, z), many(z, 14), c);
    } else {
      quad(P(x0, h, z0), P(x1, h, z0), P(x1, h, z1), P(x0, h, z1), 1, c);
      face(P(x0, h, z0), P(x1, h, z0), P(x0, h, z1), many(z, 40), c);
      edge(P(x0, h, z0), P(x1, h, z0), many(z, 40), c);
      edge(P(x0, h, z1), P(x1, h, z1), many(z, 24), c);
      for (const q of [x0, x1]) {
        edge(P(q, h, z0), P(q, h, z1), many(z, 20), c);
        edge(P(q, 0, z0), P(q, h, z0), many(z, 22 * big), c);
      }
      // floors
      for (let f = 17; f < h - 8; f += 17) edge(P(x0, f, z0), P(x1, f, z0), many(z, 11), c);
    }
    return k;
  };
  const house = (x, z, s, b = 1) =>
    block(
      x,
      z,
      (46 + 22 * R(s)) * b,
      (38 + 16 * R(s + 1)) * b,
      (17 + 9 * R(s + 2)) * b,
      R(s + 4) < 0.25 ? 0 : (9 + 8 * R(s + 3)) * b,
    );
  // crowns are thin at the edge and dense on top, the way a laser from above sees them
  const tree = (x, z, s, size = 13 + 14 * R(s)) => {
    const y = hill(x, z),
      tall = size * (1.9 + 0.9 * R(s + 3));
    for (let i = many(z, 300 * (size / 20)); i--;) {
      const a = rand() * 6.283,
        v = rand(),
        q = Math.sqrt(1 - v * v) * (0.72 + 0.38 * rand()),
        lump = 1 + 0.22 * Math.sin(a * 3 + s) + 0.12 * Math.sin(a * 5 + s * 2);
      point(
        x + Math.cos(a) * q * size * lump,
        y + tall * 0.45 + v * tall * 0.62 * (0.8 + 0.25 * rand()),
        z + Math.sin(a) * q * size * lump,
        'tree',
      );
    }
    for (let i = many(z, 9); i--;) point(x + rand() * 2 - 1, y + rand() * tall * 0.5, z, 'soil');
  };
  const stalk = (x, z, s, c) => {
    const h = 34 * s;
    for (let i = many(z, 20); i--;) {
      const v = rand(),
        o = Math.sin(v * 11) * 9 * s * (1 - v * 0.6) * (rand() < 0.5 ? 1 : 0.2);
      point(x + o, h * v, z + (rand() - 0.5) * 6, c);
    }
  };
  /* fields and orchard */
  for (let i = -46; i < 30; i++)
    for (let j = 0; j < 28; j++) {
      const x = -70 + i * 32,
        z = 120 + j * 46,
        ti = Math.floor((x + 90) / T),
        tj = Math.floor((z - 100) / T);
      if (md(ti, 6) === 5 || md(tj, 7) === 6 || (x > 150 && x < 390 && z > 250 && z < 620)) continue;
      const k = md(Math.floor(ti / 6) * 2 + Math.floor(tj / 7) * 3, 5);
      if (k !== 1) stalk(x + R(i + j * 9) * 6, z, 0.8 + 0.4 * R(i * 3 + j), k === 3 ? 'gold' : 'crop');
    }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) tree(170 + i * 62, 275 + j * 72, i * 5 + j, 21);
  for (let x = 4745; x < 5160; x += 26)
    for (let z = 550; z < 930; z += 36) if (island(x, z) < 0.76) stalk(x, z, 0.9 + 0.4 * R(x + z), 'crop');
  [
    [430, 360],
    [455, 985],
    [90, 620],
    [850, 300],
  ].forEach((p, i) => house(p[0], p[1], i * 9, 1.15));
  /* villages along the river, and a market town */
  for (let i = 0; i < 46; i++) {
    const x = 930 + R(i) * 820,
      z = 130 + R(i + 50) * 1500;
    if (Math.abs(x - river(z)) > 150) house(x, z, i * 11);
  }
  for (let i = 0; i < 130; i++) {
    const x = 900 + R(i + 9) * 880,
      z = 120 + R(i + 80) * 2000;
    if (Math.abs(x - river(z)) > 105) tree(x, z, i);
  }
  for (let i = 0; i < 74; i++) {
    const a = R(i + 300) * 6.28,
      r = 190 + R(i + 400) * 640,
      x = 2220 + Math.cos(a) * r * 0.72,
      z = 560 + Math.sin(a) * r;
    if (z > 125 && x < 2650) house(x, z, i * 13);
  }
  for (let i = 0; i < 100; i++) {
    const x = 1790 + R(i + 500) * 860,
      z = 120 + R(i + 600) * 2000;
    if (Math.hypot(x - 2220, z - 480) > 150) tree(x, z, i + 7);
  }
  for (let i = 0; i < 8; i++) block(2145 + (i % 4) * 48, 440 + Math.floor(i / 4) * 80, 34, 26, 14, 0);
  /* the city */
  for (let i = 30; i < 45; i++)
    for (let j = 0; j < 24; j++) {
      if (i % 4 === 1 || j % 4 === 2) continue;
      const x = i * T - 45,
        z = 145 + j * T,
        u = R(i * 3 + j * 17);
      if (x < 2700 || x > coast(z) - 70) continue;
      if (cleared(x, z)) {
        // footprints of the houses that were there
        for (const [ox, oz] of [
          [-20, -20],
          [22, -20],
          [-20, 22],
          [22, 22],
        ]) {
          const [a, b, c, d] = [x + ox - 15, x + ox + 15, z + oz - 13, z + oz + 13];
          for (const [p, q] of [
            [
              [a, 1, c],
              [b, 1, c],
            ],
            [
              [b, 1, c],
              [b, 1, d],
            ],
            [
              [b, 1, d],
              [a, 1, d],
            ],
            [
              [a, 1, d],
              [a, 1, c],
            ],
          ])
            edge(p, q, many(z, 20), 'lost');
        }
        continue;
      }
      const mid = Math.exp(-(((x - 3420) / 330) ** 2 + ((z - 980) / 420) ** 2));
      if (u < 0.12) {
        tree(x - 18, z, i + j);
        tree(x + 20, z + 16, i * j);
      } else if (mid > 0.3) block(x, z, 46 + 20 * u, 50, 50 + mid * 230 * (0.4 + 0.8 * R(i * 5 + j)), 0);
      else
        for (const [a, b] of [
          [-21, -20],
          [22, -19],
          [-20, 22],
          [22, 21],
        ])
          if (R(i * 9 + j * 5 + a + b * 3) < 0.88) house(x + a, z + b, i * 5 + j + a * b, 0.62);
          else tree(x + a, z + b, i + j * 3, 11);
    }
  return { pts, tri };
}

// Shared by both programs: from the landscape to the window
const VIEW = `precision highp float;
uniform vec3 cam; uniform vec4 lens; uniform sampler2D seen; uniform float xb, bw, time, wet;
uniform vec3 hor, base;
vec4 look(vec3 p) {
  float D = p.z - cam.z, k = lens.x / D;
  float X = lens.z * .5 + (p.x - cam.x) * k, Y = lens.y + (cam.y - p.y) * k;
  return vec4((X / lens.z * 2. - 1.) * D, (1. - Y / lens.w * 2.) * D, D - 120., D);
}
float track(vec3 p) { return p.x - (p.z - 560.) * .12; }
float memory(vec3 p) { return texture2D(seen, vec2((track(p) - (${S0}.)) / ${S1}., .5)).r; }
`;
const POINT_V = `${VIEW}
attribute vec4 at; attribute vec4 col; uniform float px;
varying vec4 ink;
void main() {
  vec3 p = at.xyz, c = col.rgb; float D = p.z - cam.z, m = memory(p), r = col.a;
  bool water = at.w < wet * (.93 + .14 * r);
  if (water) { p.y = 2.5 * sin(p.x * .021 + time * 1.1) + 2. * sin(p.z * .03 + time * .8); c = vec3(.38, .68, .89); }
  float ring = 0.;
  if (at.w == 0. && cam.x > 3900.) {
    float d = distance(p.xz, vec2(4480., 520.)), w = fract(d / 150. - time * .35);
    ring = smoothstep(.16, 0., abs(w - .5)) * smoothstep(470., 60., d);
    p.y += ring * 9.;
  }
  gl_Position = look(p); gl_Position.z -= .012 * D;
  float under = smoothstep(bw, bw * .8, abs(track(p) - xb));
  float sweep = under * smoothstep(130., 0., abs(p.z - (2300. - mod(time * 620., 2900.))));
  float up = min(1., p.y / 160.);
  vec3 raw = mix(vec3(.40, .48, .60), vec3(.74, .80, .88), up) * (.55 + .45 * r);
  if (c.r > .9 && c.b > .3) c = mix(c, vec3(1., .86, .70), min(1., p.y / 210.)); // roofs orange, high floors pale
  vec3 lit = c * (.72 + .4 * r) * (1. + .25 * up);
  vec3 q = mix(raw, lit, m) + under * .1 + sweep * .4 + ring * .5;
  float fog = smoothstep(500., 4200., D);
  ink = vec4(mix(q, hor, fog * .6), (water ? .78 : .92) * (1. - .55 * fog) * mix(.62, 1., m));
  gl_PointSize = clamp(980. / D, 1., 2.5) * px * (1. + sweep * .5 + ring * .6);
}`;
const POINT_F = `precision mediump float; varying vec4 ink;
void main() { vec2 d = gl_PointCoord - .5; if (dot(d, d) > .25) discard; gl_FragColor = ink; }`;
const FACE_V = `${VIEW}
attribute vec4 at; attribute vec4 col; varying vec3 w; varying vec3 c; varying float light, m, D;
void main() { gl_Position = look(at.xyz); w = at.xyz; c = col.rgb; light = at.w; m = memory(at.xyz); D = at.z - cam.z; }`;
const FACE_F = `precision highp float;
uniform vec3 hor, base; uniform float wet, xb, bw; varying vec3 w; varying vec3 c; varying float light, m, D;
void main() {
  vec3 q = base * (1. + light * .55);
  if (light > 0.) q = mix(q, c * (.3 + .45 * light), .05 + .17 * m);
  else {
    float e = abs(w.x - 1330. - 150. * sin(w.z / 340.)), sea = w.x - 4050. - 70. * sin(w.z / 210.);
    float isle = length(vec2((w.x - 4950.) / 270., (w.z - 730.) / 250.));
    float wetness = max(smoothstep(wet + 3., wet - 3., e) * smoothstep(2350., 2050., w.z), smoothstep(-3., 3., sea) * smoothstep(1., 1.02, isle));
    q = mix(mix(q, c * .5, .22 * m), mix(q, vec3(.13, .34, .52), .35 + .5 * m), wetness);
  }
  float under = smoothstep(bw, bw - 6., abs(w.x - (w.z - 560.) * .12 - xb));
  q += under * .035;
  gl_FragColor = vec4(mix(q, hor, smoothstep(700., 4300., D) * .8), 1.);
}`;
const SKY_V = `attribute vec2 at; void main() { gl_Position = vec4(at, .9999, 1.); }`;
const SKY_F = `precision highp float; uniform vec4 lens; uniform float px, stars, edge, words; uniform vec3 top, hor, disc, glow;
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
  gl_FragColor = vec4(q, 1.);
}`;

function painter(cv, dense) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const { pts, tri } = build(dense);
  // one buffer, sorted by x, so that only the part in view is drawn
  const pack = (list) => {
    const n = list.length / 8,
      order = [...Array(n).keys()];
    const size = list === tri ? 3 : 1;
    const groups = order.filter((i) => i % size === 0).sort((a, b) => list[a * 8] - list[b * 8]);
    const f = new Float32Array(n * 5),
      b = new Uint8Array(f.buffer);
    let k = 0;
    for (const g of groups)
      for (let i = g; i < g + size; i++, k++) {
        for (let q = 0; q < 4; q++) f[k * 5 + q] = list[i * 8 + q];
        for (let q = 0; q < 4; q++) b[k * 20 + 16 + q] = list[i * 8 + 4 + q];
      }
    return { f, n };
  };
  const P = pack(pts),
    F = pack(tri);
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
    return { p, u, at: gl.getAttribLocation(p, 'at'), col: gl.getAttribLocation(p, 'col') };
  };
  const buffer = (data) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };
  const setup = () => {
    A = {
      sky: { ...program(SKY_V, SKY_F), b: buffer(new Float32Array([-1, -1, 3, -1, -1, 3])) },
      face: { ...program(FACE_V, FACE_F), b: buffer(F.f), of: F },
      point: { ...program(POINT_V, POINT_F), b: buffer(P.f), of: P },
    };
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  };
  setup();
  // phones take the graphics memory back when the page is in the background
  cv.addEventListener('webglcontextlost', (e) => e.preventDefault());
  cv.addEventListener('webglcontextrestored', setup);
  const from = ({ f, n }, x) => {
    let a = 0,
      b = n;
    while (a < b) {
      const m = (a + b) >> 1;
      f[m * 5] < x ? (a = m + 1) : (b = m);
    }
    return a;
  };
  return (values, memory, left, right) => {
    if (gl.isContextLost()) return;
    for (let i = 0; i < NS; i++) seen[i * 4] = memory[i] * 255;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NS, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, seen);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    for (const [name, q] of Object.entries(A)) {
      gl.useProgram(q.p);
      for (const [k, v] of Object.entries(values))
        if (q.u[k]) Array.isArray(v) ? gl[`uniform${v.length}fv`](q.u[k], v) : gl.uniform1f(q.u[k], v);
      gl.bindBuffer(gl.ARRAY_BUFFER, q.b);
      gl.enableVertexAttribArray(q.at);
      if (name === 'sky') {
        gl.disable(gl.DEPTH_TEST);
        gl.vertexAttribPointer(q.at, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        continue;
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(name === 'face');
      gl.vertexAttribPointer(q.at, 4, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(q.col);
      gl.vertexAttribPointer(q.col, 4, gl.UNSIGNED_BYTE, true, 20, 16);
      if (name === 'face') gl.drawArrays(gl.TRIANGLES, 0, q.of.n);
      else {
        const a = from(q.of, left);
        gl.drawArrays(gl.POINTS, a, from(q.of, right) - a);
      }
      gl.disableVertexAttribArray(q.col);
    }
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
  const paint = painter(cv, innerWidth < 700 ? 1.5 : 1);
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
    if (S.onmove) S.onmove(S.q);
    const i0 = Math.min(POSE.length - 2, Math.floor(S.q)),
      u = Math.min(1, Math.max(0, (S.q - i0 - 0.1) / 0.8)),
      e = u * u * (3 - 2 * u);
    // text heights blend with the same movement, so horizon, satellite and camera travel together
    S.base = (S.bases[i0] ?? 0) + ((S.bases[i0 + 1] ?? 0) - (S.bases[i0] ?? 0)) * e;
    for (let i = 0; i < 3; i++) {
      const lift = i === 1 ? Math.sin(Math.PI * e) * 70 : 0;
      S.pose[i] = POSE[i0][i] + (POSE[i0 + 1][i] - POSE[i0][i]) * e + lift;
    }
    const cx = S.pose[0] + (still ? 0 : Math.sin(t * 0.16) * 45),
      ch = S.pose[1],
      cz = S.pose[2],
      flood = Math.max(0, 1 - Math.abs(S.q - 2));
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
    const wide = (4000 * W) / 2 / F;
    paint?.(
      {
        cam: [cx, ch, cz],
        lens: [F, hz, W, H],
        seen: 0,
        xb: S.xb,
        bw,
        time: t,
        wet,
        px: dpr,
        hor: unit(M.hor),
        top: unit(M.top),
        base: unit(M.ground),
        stars: M.stars,
        edge,
        words: S.base,
        // the sun or moon, on wide screens past the end of the sentence, on narrow ones under it
        disc: [W * (0.75 + 0.18 * disc.x), edge - 8 - (edge - S.base - (W > 800 ? 8 : dr + 14)) * disc.up, dr],
        glow: disc.sun ? [1, 0.72 + 0.2 * disc.up, 0.45 + 0.4 * disc.up] : [0.86, 0.89, 0.93],
      },
      memory,
      cx - wide,
      cx + wide,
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
    steer(px) {
      S.mouse = px;
      S.mt = S.t;
    },
  };
}
