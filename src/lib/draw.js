// Everything that is drawn as SVG: neighbourhoods seen from above, project pictures, the maize field.
// Each function returns path strings, so the same code runs at build time and in the browser.
export const f1 = (v) => v.toFixed(1);
export const rnd = (n) => {
  const q = Math.sin(n) * 9973;
  return q - Math.floor(q);
};
export const oval = (x, y, a, b) =>
  `M${f1(x - a)} ${f1(y)}a${f1(a)} ${f1(b)} 0 1 0 ${f1(2 * a)} 0a${f1(a)} ${f1(b)} 0 1 0 ${f1(-2 * a)} 0z`;
export const dot = (x, y) => `M${f1(x)} ${f1(y)}h0`;
export const ring = (x, y, r) => oval(x, y, r, r);
export const range = (n) => [...Array(n).keys()];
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

// zones: true groups the houses in three tones by neighbourhood, like a finished map
const hull = (p) => {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const side = (q) => {
    const h = [];
    for (const v of q) {
      while (h.length > 1 && turn(h.at(-2), h.at(-1), v) <= 0) h.pop();
      h.push(v);
    }
    return h.slice(0, -1);
  };
  return [...side(p), ...side([...p].reverse())];
};
export function town({ t, d, o, w, s, gap, zones }) {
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
    low: '', // shaded half of a pitched roof
    rim: '', // sunlit edge of a roof
    lamp: '',
    lot: '',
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
    // uneven crowns, lit from the top right like everything else
    const crown = (cx, cy, k, turn) => {
      const p = range(9).map((i) => {
        const v = (i / 9) * 6.2832,
          q = k * (1 + 0.17 * Math.sin(v * 3 + turn) + 0.09 * Math.sin(v * 4 + turn * 2));
        return [cx + Math.cos(v) * q, cy + Math.sin(v) * q];
      });
      const mid = (i) => [0, 1].map((n) => f1((p[i % 9][n] + p[(i + 1) % 9][n]) / 2)).join(' ');
      return `M${mid(8)}` + p.map((v, i) => `Q${f1(v[0])} ${f1(v[1])} ${mid(i)}`).join('') + 'z';
    };
    const turn = x * 0.7 + y;
    o1.ts += crown(a - r * 0.75, b + r * 0.6, r, turn);
    o1.tr += crown(a, b, r * 1.08, turn);
    o1.th += crown(a + r * 0.24, b - r * 0.26, r * 0.62, turn + 1);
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
        if (gap && Math.hypot(x - gap[0], y - gap[1]) < gap[2]) {
          o1.gone += poly(q);
          const e = c * 0.5;
          o1.lot += poly([
            [x - e, y - e],
            [x + e, y - e],
            [x + e, y + e],
            [x - e, y + e],
          ]);
        } else {
          const z = c * (0.16 + 0.16 * R(k + 11)),
            foot = q.map((v) => W(v[0], v[1]));
          o1.sh +=
            'M' +
            hull([...foot, ...foot.map((v) => [v[0] - z, v[1] + z * 0.8])])
              .map((v) => f1(v[0]) + ' ' + f1(v[1]))
              .join('L') +
            'z';
          const u = zones
            ? 0.5 + 0.3 * Math.sin(x / 74 + 1) + 0.3 * Math.cos(y / 58 + x / 160) + 0.12 * (R(k + 3) - 0.5)
            : R(k + 3);
          o1[u < 0.45 ? 'h1' : u < 0.75 ? 'h2' : 'h3'] += poly(q);
          if (R(k + 12) < 0.72) {
            o1.low += poly([[x - hw, y], [x + hw, y], q[2], q[3]]);
            o1.rim += `M${P(x - hw, y)}L${P(x + hw, y)}`;
          } else
            o1.rim += poly([
              [x - hw * 0.8, y - hh * 0.76],
              [x + hw * 0.8, y - hh * 0.76],
              [x + hw * 0.8, y + hh * 0.76],
              [x - hw * 0.8, y + hh * 0.76],
            ]);
          // at night, a light at the door of some houses
          if (R(k + 13) < 0.5) o1.lamp += dot(...W(x + hw * (R(k + 14) - 0.5), y + hh + 1.5));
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

// The same neighbourhood as SVG, for the pages and for the parts drawn in the browser
export const townSvg = (t) =>
  `<path d="M-9 -9H490V350H-9z" fill="var(--ground)"/><path d="${t.lot}" fill="var(--bare)"/><g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${t.rv}${t.rh}" stroke="var(--road)" stroke-width="${t.rw}"/><path d="${t.riv}" stroke="var(--bank)" stroke-width="48"/><path d="${t.riv}" stroke="var(--water)" stroke-width="45.5"/><path d="${t.riv}" stroke="var(--bank)" stroke-opacity=".35" stroke-width="28"/><path d="${t.riv}" stroke="var(--water)" stroke-width="26.8"/></g><path d="${t.ts}${t.sh}" fill="var(--shadow)"/><g class="lamps" fill="none" stroke="#ffc27a" stroke-linecap="round"><path d="${t.lamp}" stroke-opacity=".10" stroke-width="22"/><path d="${t.lamp}" stroke-opacity=".20" stroke-width="11"/></g><path d="${t.h1}" fill="var(--roof-1)"/><path d="${t.h2}" fill="var(--roof-2)"/><path d="${t.h3}" fill="var(--roof-3)"/><path d="${t.low}" fill="var(--shadow)" fill-opacity=".34"/><path d="${t.rim}" fill="none" stroke="var(--rim)" stroke-width=".9"/><path d="${t.tr}" fill="var(--tree)"/><path d="${t.th}" fill="var(--tree-lit)"/><path class="lamps" d="${t.lamp}" fill="none" stroke="#ffdf9e" stroke-linecap="round" stroke-width="2.4"/><path d="${t.gone}" fill="var(--lost)" fill-opacity=".14" stroke="var(--lost)" stroke-width="2"/>`;
