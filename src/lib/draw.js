// Everything that is drawn as SVG: neighbourhoods seen from above, project pictures, the maize field.
// Each function returns path strings, so the same code runs at build time and in the browser.
export const f1 = (v) => v.toFixed(1);
export const rnd = (n) => {
  const q = Math.sin(n) * 9973;
  return q - Math.floor(q);
};
export const oval = (x, y, a, b) =>
  `M${f1(x - a)} ${f1(y)}a${f1(a)} ${f1(b)} 0 1 0 ${f1(2 * a)} 0a${f1(a)} ${f1(b)} 0 1 0 ${f1(-2 * a)} 0z`;
export const dot = (x, y) => `M${f1(x)} ${f1(y)}h0`,
  ring = (x, y, r) => oval(x, y, r, r),
  range = (n) => [...Array(n).keys()];
/* line drawings: m = quiet lines, f = fill, s = solid shape, l = main lines, d = dots, a = accent */
export const ART = {
  // a pin on a map, sound spreading from its foot and a sound wave in its head
  place: () => ({
    m: 'M0 214L640 176M0 330L640 262M96 360L214 150M560 360L446 150M0 262C150 250 200 300 330 292S540 214 640 226',
    f: oval(320, 272, 250, 62) + oval(320, 272, 150, 37),
    l: oval(320, 272, 250, 62) + oval(320, 272, 150, 37) + oval(320, 272, 62, 15),
    d: 'M0 0',
    s: 'M320 272C304 228 236 196 236 126a84 84 0 1 1 168 0C404 196 336 228 320 272z',
    a: range(7)
      .map((i) => [272 + i * 16, [12, 26, 44, 20, 36, 28, 10][i]])
      .map(([x, h]) => `M${x} ${f1(126 - h)}V${f1(126 + h)}`)
      .join(''),
  }),
  film: () => ({
    m: range(6)
      .map((i) => `M60 ${90 + i * 36}C200 ${40 + i * 40} 420 ${150 + i * 24} 580 ${70 + i * 40}`)
      .join(''),
    f: ring(320, 180, 74),
    l: ring(320, 180, 74),
    d: 'M0 0',
    a: 'M300 146v68l56-34z',
  }),
  swap: () => {
    const c = [
      [110, 120],
      [190, 250],
      [250, 110],
      [330, 230],
      [420, 120],
      [470, 270],
      [550, 170],
    ];
    return {
      m: c.flatMap((p, i) => c.slice(i + 1).map((q) => `M${p}Q${(p[0] + q[0]) / 2} ${Math.min(p[1], q[1]) - 46} ${q}`)).join(''),
      f: c.map((p) => ring(p[0], p[1], 26)).join(''),
      l: c.map((p) => ring(p[0], p[1], 26)).join(''),
      d: c.map((p) => dot(p[0], p[1])).join(''),
      a: 'M110 120Q330 -30 550 170',
    };
  },
  check: () => {
    const ok = [],
      no = [];
    range(8).forEach((r) => range(14).forEach((c) => (rnd(r * 13 + c * 5.7) > 0.2 ? ok : no).push([86 + c * 36, 54 + r * 36])));
    return {
      m: 'M0 0',
      f: 'M0 0',
      l: 'M0 0',
      d: ok.map((p) => dot(...p)).join(''),
      a: no.map((p) => ring(p[0], p[1], 8)).join(''),
    };
  },
  truck: () => ({
    m: range(7)
      .map((i) => oval(250 + i * 9, 190 - i * 4, 230 - i * 31, 150 - i * 20))
      .join(''),
    f: oval(304, 166, 44, 30),
    l: 'M70 300C150 280 160 210 240 220S330 120 410 130S500 70 580 60',
    d: dot(70, 300) + dot(240, 220) + dot(410, 130) + dot(580, 60),
    a: 'M0 0',
  }),
  bowl: () => {
    const p = range(70).map((i) => [60 + rnd(i * 3.3) * 520, 40 + rnd(i * 8.9) * 280]),
      h = [
        [220, 150],
        [450, 220],
      ],
      near = (q) => Math.min(...h.map((k) => Math.hypot(q[0] - k[0], q[1] - k[1])));
    return {
      m: h.map((k) => [60, 95, 130].map((r) => ring(k[0], k[1], r)).join('')).join(''),
      f: h.map((k) => ring(k[0], k[1], 95)).join(''),
      l: p
        .filter((q) => near(q) >= 95)
        .map((q) => ring(q[0], q[1], 4))
        .join(''),
      d: p
        .filter((q) => near(q) < 95)
        .map((q) => dot(...q))
        .join(''),
      a: h.map((k) => ring(k[0], k[1], 9)).join(''),
    };
  },
  crack: () => {
    const b = [
      [80, 150, 70],
      [166, 200, 60],
      [242, 110, 76],
      [334, 170, 64],
      [414, 130, 70],
      [500, 210, 66],
    ];
    return {
      m:
        'M40 300H600' +
        b
          .map(([x, y, w]) =>
            range(3)
              .map((i) => `M${x + 14} ${y + 24 + i * 28}h${w - 28}`)
              .join(''),
          )
          .join(''),
      f: b.map(([x, y, w]) => `M${x} 300V${y}h${w}V300z`).join(''),
      l: b
        .map(([x, y, w], i) => (i === 3 ? `M${x} 300V${y + 40}l20 -16 14 22 16 -30 14 10V300` : `M${x} 300V${y}h${w}V300`))
        .join(''),
      d: 'M0 0',
      a: 'M322 120h-14v36M410 120h14v36M308 278v34h14M424 278v34h-14M276 110l12 40-16 30 14 44',
    };
  },
  bug: () => ({
    m: 'M260 80C276 54 310 44 340 56C326 82 292 92 260 80z',
    f: 'M262 92C334 66 420 108 448 188C470 252 436 304 374 306C330 307 300 288 262 270C212 246 186 208 196 158C202 124 230 104 262 92z',
    l: 'M262 92C334 66 420 108 448 188C470 252 436 304 374 306C330 307 300 288 262 270C212 246 186 208 196 158C202 124 230 104 262 92zM256 95C252 80 254 66 262 54',
    d: dot(352, 176) + dot(372, 192) + dot(348, 204) + dot(368, 220) + dot(388, 206),
    a: 'M326 160v-16h18M396 144h18v16M414 228v16h-18M344 244h-18v-16',
  }),
  wave: () => ({
    m: 'M40 120C140 110 170 230 260 250S400 260 450 200S540 90 600 84',
    f: 'M150 188H470C450 214 430 250 350 256S190 250 150 188z',
    l: range(3)
      .map((i) => `M${170 + i * 24} ${200 + i * 18}q18 -9 36 0t36 0t36 0t36 0t36 0${i < 2 ? 't36 0' : ''}`)
      .join(''),
    d: 'M0 0',
    a: 'M84 124V98l18 -15 18 15v30M528 100V70l18 -15 18 15v18',
  }),
  tree: () => {
    const g = [],
      c = [];
    range(230).forEach((i) => {
      const x = 50 + rnd(i * 1.7) * 540,
        tr = [120, 230, 330, 440, 530].find((t) => Math.abs(x - t) < 38),
        u = rnd(i * 5.3);
      if (tr) {
        const s = 1 - ((x - tr) / 40) ** 2;
        c.push([x, 270 - 60 - s * 110 * u]);
      } else g.push([x, 276 + u * 14]);
    });
    return {
      m: range(9)
        .map((i) => `M320 20L${60 + i * 65} 290`)
        .join(''),
      f: 'M0 0',
      l: g.map((p) => ring(p[0], p[1], 1.5)).join(''),
      d: c.map((p) => dot(...p)).join(''),
      a: 'M296 20h48M320 12v16',
    };
  },
};

const PALS = [
  ['ink', 'Ink'],
  ['night', 'Night map'],
  ['blue', 'Dark cyanotype'],
];
export const wave = (v, n) => {
  const e = v.slice(0, n + 1),
    X = (i) => 20 + (i * 600) / 71,
    h = (q) => Math.max(3, q * 1.25);
  if (e.length < 2) return 'M0 0';
  let u = 'M' + X(0) + ' 150',
    d = '';
  e.forEach((q, i) => {
    if (i) {
      const m = f1((X(i - 1) + X(i)) / 2);
      u += `C${m} ${f1(150 - h(e[i - 1]))} ${m} ${f1(150 - h(q))} ${f1(X(i))} ${f1(150 - h(q))}`;
      d = `C${m} ${f1(150 + h(q))} ${m} ${f1(150 + h(e[i - 1]))} ${f1(X(i - 1))} ${f1(150 + h(e[i - 1]))}` + d;
    } else u += `V${f1(150 - h(q))}`;
  });
  return u + `V${f1(150 + h(e[e.length - 1]))}` + d + 'z';
};
/* a drawn neighbourhood from above. t trees, d density, o straight streets, w river, s seed; gap removes a patch of houses */
// The neighbourhood of the radar project, and the part of it that gets demolished.
export const BLOCK = { t: 0.25, d: 0.55, o: 0.95, w: 0, s: 4 };
export const GAP = [235, 165, 82];

export function town({ t, d, o, w, s, gap }) {
  const c = 66 - 34 * d,
    A = (1 - o) * 24,
    R = (n) => rnd(n + s * 137.3),
    W = (x, y) => [
      x + A * Math.sin(y / 70 + s) + A * 0.45 * Math.sin(y / 33 + s * 2),
      y + A * Math.sin(x / 85 + s * 1.7) + A * 0.45 * Math.sin(x / 39 + s),
    ],
    P = (x, y) => {
      const q = W(x, y);
      return f1(q[0]) + ' ' + f1(q[1]);
    };
  const rx = (y) => 250 + 70 * Math.sin(y / 95 + s),
    wet = (x, y, m) => w && Math.abs(W(x, y)[0] - rx(W(x, y)[1])) < m;
  const line = (f, a, b) => {
    let u = '';
    for (let v = a; v <= b; v += 16) u += (u ? 'L' : 'M') + P(...f(v));
    return u;
  };
  const o1 = {
    rv: '',
    rh: '',
    riv: 'M0 -99h0',
    rw: 9 - 4 * d,
    sh: '',
    h1: '',
    h2: '',
    h3: '',
    hd: '',
    gone: '',
    ts: '',
    tr: '',
    th: '',
  };
  const n0 = -1,
    nx = Math.ceil(540 / c),
    ny = Math.ceil(400 / c);
  for (let i = n0; i <= nx; i++) if ((i + 1) % 4 === 0) o1.rv += line((v) => [i * c, v], -60, 400);
  for (let j = n0; j <= ny; j++) if ((j + 1) % 3 === 0) o1.rh += line((v) => [v, j * c], -60, 540);
  if (w) {
    o1.riv = '';
    for (let y = -20; y <= 360; y += 12) o1.riv += (o1.riv ? 'L' : 'M') + f1(rx(y)) + ' ' + y;
  }
  const tree = (x, y, r) => {
    if (wet(x, y, 27)) return;
    const [a, b] = W(x, y);
    o1.ts += oval(a + 2.5, b + 3, r, r);
    o1.tr += oval(a, b, r, r);
    o1.th += oval(a - r * 0.25, b - r * 0.3, r * 0.5, r * 0.5);
  };
  for (let i = n0; i < nx; i++)
    for (let j = n0; j < ny; j++) {
      const k = i * 17.3 + j * 5.9,
        x = (i + 0.5) * c,
        y = (j + 0.5) * c,
        g = 0.54 + 0.24 * d,
        hw = c * g * (0.42 + 0.1 * R(k)),
        hh = c * g * (0.36 + 0.14 * R(k + 1)),
        empty = R(k + 2) < 0.05 + 0.2 * (1 - d) + 0.1 * t;
      if (!empty && !wet(x, y, 30 + hw)) {
        const q = [
            [x - hw, y - hh],
            [x + hw, y - hh],
            [x + hw, y + hh],
            [x - hw, y + hh],
          ],
          poly = (p) => 'M' + p.map((v) => P(v[0], v[1])).join('L') + 'z';
        if (gap && Math.hypot(x - gap[0], y - gap[1]) < gap[2]) o1.gone += poly(q);
        else {
          const z = 2 + 2 * (1 - d);
          o1.sh +=
            'M' +
            q
              .map((v) => {
                const e = W(v[0], v[1]);
                return f1(e[0] + z) + ' ' + f1(e[1] + z * 1.3);
              })
              .join('L') +
            'z';
          const u = R(k + 3);
          o1[u < 0.45 ? 'h1' : u < 0.75 ? 'h2' : 'h3'] += poly(q);
          o1.hd += poly([[x - hw, y], [x + hw, y], q[2], q[3]]);
        }
      } else if (!gap || Math.hypot(x - gap[0], y - gap[1]) > gap[2])
        for (let m = 0; m < Math.round(t * 5); m++)
          tree(x + (R(k + m * 3.1) - 0.5) * c * 0.75, y + (R(k + m * 4.7 + 9) - 0.5) * c * 0.75, c * (0.12 + 0.09 * R(k + m)));
      if (R(k + 5) < t * 1.1) tree(x + hw + c * 0.1, y - hh * R(k + 6), c * (0.09 + 0.07 * R(k + 7)));
      if (R(k + 8) < t * 0.9 - 0.1) tree(x - hw * 0.6, y + hh + c * 0.09, c * (0.09 + 0.06 * R(k + 4)));
    }
  for (const m in o1) if (o1[m] === '') o1[m] = 'M0 -99h0';
  return o1;
}
