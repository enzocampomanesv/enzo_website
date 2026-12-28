import { skyAt, discAt } from './daylight.js';

// The flight: a drawn landscape in perspective, painted on a 2D canvas.
// It starts dim; colour appears where the satellite has looked.
export function createFlight(cv) {
  const HEX = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
    mx = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const C = {};
  Object.entries({
    grass: '#5c9a63',
    grass2: '#6cab6b',
    leaf: '#a9cf62',
    maize: '#7fb857',
    gold: '#e8bf5a',
    soil: '#a8694a',
    water: '#5fb0e6',
    deep: '#3f8fd0',
    sand: '#f1dfb4',
    pave: '#7c8fb0',
    pave2: '#8a9cbb',
    road: '#c3cde0',
    dirt: '#d9b98a',
    wall: '#f3e6c8',
    wall2: '#fbf3df',
    r1: '#ee8f58',
    r2: '#d4694a',
    r3: '#f3c27a',
    tree: '#4f9560',
    hi: '#93c96d',
    tower: '#b9c9e4',
    tower2: '#f1d9b0',
    tower3: '#ee9a68',
    win: '#fff2b8',
    white: '#ffffff',
    trunk: '#7a5138',
  }).forEach(([k, v]) => (C[k] = HEX(v)));
  const R = (n) => {
      const q = Math.sin(n * 127.1 + 3.7) * 43758.5;
      return q - Math.floor(q);
    },
    river = (z) => 1330 + 150 * Math.sin(z / 340),
    coast = (z) => 3990 + 70 * Math.sin(z / 210);
  const tiles = [],
    objs = [],
    T = 90,
    add = (o) => objs.push(Object.assign({ m: 0 }, o));
  // Radar change detection: a city block where the houses are gone
  const cleared = (x, z) => x > 3690 && x < 3960 && z > 370 && z < 640;
  const md = (n, m) => ((n % m) + m) % m;
  for (let i = -14; i < 74; i++)
    for (let j = 0; j < 26; j++) {
      const x = i * T - 90,
        z = 100 + j * T,
        X = x + 45,
        Z = z + 45,
        u = R(i * 7 + j * 31);
      let c,
        e = 1e9,
        h = 0;
      if (X > coast(Z)) {
        c = X - coast(Z) < 100 ? 'sand' : X - coast(Z) < 330 ? 'water' : 'deep';
        h = c === 'sand' ? 0 : 1;
        // Crop World Model: a maize field on an island of its own
        if (X > 4720 && X < 5180 && Z > 500 && Z < 960) {
          c = X > 4810 && X < 5090 && Z > 590 && Z < 870 ? 'soil' : 'sand';
          h = 0;
        }
      } else if (cleared(X, Z)) c = u < 0.3 ? 'sand' : 'dirt';
      else if (X > 2680) c = i % 4 === 1 || j % 4 === 2 ? 'road' : u < 0.13 ? 'grass' : u < 0.55 ? 'pave' : 'pave2';
      else if (X > 1780) c = Math.hypot(X - 2220, Z - 480) < 120 ? 'dirt' : u < 0.2 ? 'leaf' : u < 0.6 ? 'grass' : 'grass2';
      else if (X > 900) {
        e = Math.abs(X - river(Z));
        c = e < 85 ? 'water' : u < 0.45 ? 'grass' : 'grass2';
        h = e < 85 ? 1 : 0;
      } else
        c =
          md(i, 6) === 5 || j % 7 === 6
            ? 'dirt'
            : ['soil', 'leaf', 'soil', 'gold', 'soil'][md(Math.floor(i / 6) * 2 + Math.floor(j / 7) * 3, 5)];
      tiles.push({ x, z, c, e, h, m: 0, j: 0.92 + 0.16 * u });
    }
  for (let i = -32; i < 30; i++)
    for (let j = 0; j < 21; j++) {
      const x = -70 + i * 32,
        z = 120 + j * 46,
        ti = Math.floor((x + 90) / T),
        tj = Math.floor((z - 100) / T);
      if (md(ti, 6) === 5 || tj % 7 === 6 || (x > 150 && x < 390 && z > 250 && z < 620)) continue;
      const k = md(Math.floor(ti / 6) * 2 + Math.floor(tj / 7) * 3, 5);
      if (k !== 1 && k !== 3)
        add({
          k: 'crop',
          x: x + R(i + j * 9) * 6,
          z,
          s: 0.8 + 0.4 * R(i * 3 + j),
          c: k === 3 ? 'gold' : 'maize',
        });
    }
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 7; j++)
      add({
        k: 'crop',
        x: 4826 + i * 32,
        z: 580 + j * 42,
        s: 0.9 + 0.4 * R(i * 3 + j),
        c: 'maize',
      });
  const house = (x, z, n, b = 1) =>
      add({
        k: 'house',
        x,
        z,
        w: (46 + 20 * R(n)) * b,
        d: (38 + 14 * R(n + 1)) * b,
        h: (20 + 9 * R(n + 2)) * b,
        r: (16 + 8 * R(n + 3)) * b,
        c: ['r1', 'r2', 'r3', 'wall'][Math.floor(R(n + 4) * 3.4)],
        wc: R(n + 5) < 0.5 ? 'wall' : 'wall2',
      }),
    tree = (x, z, n) => add({ k: 'tree', x, z, s: 13 + 13 * R(n) });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) add({ k: 'tree', fruit: 1, x: 170 + i * 62, z: 275 + j * 72, s: 21 });
  [
    [430, 360],
    [455, 985],
    [90, 620],
    [850, 300],
  ].forEach((p, i) => house(p[0], p[1], i * 9, 1.15));
  for (let i = 0; i < 34; i++) {
    const x = 930 + R(i) * 820,
      z = 130 + R(i + 50) * 1300;
    if (Math.abs(x - river(z)) > 150) house(x, z, i * 11);
  }
  for (let i = 0; i < 90; i++) {
    const x = 900 + R(i + 9) * 880,
      z = 120 + R(i + 80) * 1500;
    if (Math.abs(x - river(z)) > 105) tree(x, z, i);
  }
  for (let i = 0; i < 54; i++) {
    const a = R(i + 300) * 6.28,
      r = 190 + R(i + 400) * 560,
      x = 2220 + Math.cos(a) * r * 0.72,
      z = 520 + Math.sin(a) * r;
    if (z > 125 && z < 1650 && x < 2650) house(x, z, i * 13);
  }
  for (let i = 0; i < 70; i++) {
    const x = 1790 + R(i + 500) * 860,
      z = 120 + R(i + 600) * 1500;
    if (Math.hypot(x - 2220, z - 480) > 150) tree(x, z, i + 7);
  }
  for (let i = 0; i < 8; i++)
    add({
      k: 'stall',
      x: 2145 + (i % 4) * 48,
      z: 440 + Math.floor(i / 4) * 80,
      c: ['r1', 'water', 'gold', 'r2'][(i * 3) % 4],
    });
  for (let i = 30; i < 45; i++)
    for (let j = 0; j < 17; j++) {
      if (i % 4 === 1 || j % 4 === 2) continue;
      const x = i * T - 45,
        z = 145 + j * T,
        u = R(i * 3 + j * 17);
      if (x < 2700 || x > coast(z) - 70 || cleared(x, z)) continue;
      const mid = Math.exp(-(((x - 3420) / 330) ** 2 + ((z - 980) / 420) ** 2));
      if (u < 0.12) {
        tree(x - 18, z, i + j);
        tree(x + 20, z + 16, i * j);
      } else if (mid > 0.3)
        add({
          k: 'tower',
          x,
          z,
          w: 52 + 18 * u,
          d: 52,
          h: 50 + mid * 230 * (0.45 + 0.75 * R(i * 5 + j)),
          c: ['tower', 'tower2', 'tower', 'tower3'][Math.floor(R(i + j * 7) * 4)],
        });
      else {
        house(x - 16, z, i * 5 + j, 0.95);
        if (u > 0.5) tree(x + 30, z - 20, i + j * 3);
      }
    }
  for (let i = 0; i < 4; i++)
    add({
      k: 'boat',
      x: [4330, 4560, 4680, 4470][i],
      z: [420, 330, 1150, 900][i],
      p: R(i) * 6,
    });
  for (let i = 0; i < 14; i++)
    add({
      k: 'car',
      x: 0,
      z: 0,
      lane: i % 7,
      sp: (i % 2 ? 1 : -1) * (46 + 30 * R(i)),
      o: R(i + 2) * 1200,
      c: ['r1', 'wall2', 'gold', 'water'][i % 4],
    });
  for (let i = 0; i < 26; i++)
    add({
      k: 'walk',
      x: 0,
      z: 0,
      a: R(i + 900) * 6.28,
      o: R(i + 950),
      sp: 0.05 + 0.05 * R(i + 970),
      c: ['r1', 'wall2', 'gold'][i % 3],
    });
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
  objs.concat(tiles).forEach((o) => {
    o.m = o.x < 2380 ? 1 : 0;
  });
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
    if (S.slow > 23 && S.scale > 0.75) {
      S.scale *= 0.85;
      S.slow = 16;
    }
    const dpr = Math.min(1.6, devicePixelRatio || 1) * S.scale;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches,
      dt = Math.max(0, Math.min(0.05, (now - (S.last || now)) / 1000));
    S.last = now;
    if (!still) S.t += dt;
    const t = S.t,
      g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const M = skyAt(S.hour),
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
    const room = half - 52 / sc(560);
    S.xb = Math.max(cx - room, Math.min(cx + room, S.xb));
    const bw = Math.min(150, half * 0.32),
      lean = (z) => S.xb + (z - 560) * 0.12;
    const paint = (c, m, z, s = 1) => {
      const f = Math.max(0, Math.min(0.78, (z - 250) / 2300)),
        b = C[c],
        q = mx(mx([b[0] * s, b[1] * s, b[2] * s], M.dim, 0.82 * (1 - m)), M.hor, f);
      return `rgb(${q[0] | 0},${q[1] | 0},${q[2] | 0})`;
    };
    const look = (o) => {
      if (still) {
        o.m = 1;
        return;
      }
      if (Math.abs(o.x + (o.k ? 0 : 45) - lean(o.z)) < bw) o.m = Math.min(1, o.m + dt * 5);
      else o.m = Math.max(0, o.m - dt / 26);
    };
    /* sky, stars, far land */
    let s = g.createLinearGradient(0, 0, 0, edge);
    s.addColorStop(0, `rgb(${M.top})`);
    // the sky stays deep behind the words, so they can be read at any hour
    s.addColorStop(Math.min(0.9, S.base / edge), `rgb(${mx(M.top, M.hor, 0.2)})`);
    s.addColorStop(1, `rgb(${M.hor})`);
    g.fillStyle = s;
    g.fillRect(0, 0, W, edge + 2);
    const dx = W * (0.75 + 0.18 * disc.x),
      dr = Math.min(30, 14 + W * 0.013),
      // on wide screens it climbs past the end of the sentence, on narrow ones it stays under it
      dy = edge - 8 - (edge - S.base - (W > 800 ? 8 : dr + 14)) * disc.up;
    g.fillStyle = disc.sun ? `rgb(${mx([255, 150, 84], [255, 240, 196], Math.min(1, disc.up * 1.6))})` : 'rgb(233,236,240)';
    g.beginPath();
    g.arc(dx, dy, disc.sun ? dr : dr * 0.72, 0, 7);
    g.fill();
    if (M.stars > 0.02)
      for (let i = 0; i < 70; i++) {
        g.fillStyle = `rgba(244,241,228,${M.stars * (0.15 + 0.45 * Math.abs(Math.sin(t * 0.7 + i)))})`;
        g.fillRect((((R(i) * 1.4 * W - cx * 0.03) % W) + W) % W, R(i + 40) * edge * 0.8, 1.6, 1.6);
      }
    s = g.createLinearGradient(0, edge - 4, 0, edge + 60);
    s.addColorStop(0, `rgb(${M.hor})`);
    s.addColorStop(1, `rgb(${M.ground})`);
    g.fillStyle = s;
    g.fillRect(0, edge - 1, W, H - edge + 1);
    g.fillStyle = `rgb(${mx(M.hor, M.ground, 0.45).map(Math.round)})`;
    g.beginPath();
    g.moveTo(0, edge + 6);
    for (let x = 0; x <= W + 20; x += 20) {
      const q = x + cx * 0.22;
      g.lineTo(x, edge - 24 - 14 * Math.sin(q / 170) - 9 * Math.sin(q / 67));
    }
    g.lineTo(W, edge + 6);
    g.lineTo(0, edge + 6);
    g.fill();
    /* ground */
    const wet = 70 + flood * 170 * Math.max(0, Math.sin(t * 0.7)) + (1 - flood) * 22 * Math.sin(t * 0.5),
      poly = (p) => {
        g.beginPath();
        g.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
        g.closePath();
        g.fill();
      };
    for (const o of tiles) {
      look(o);
      const z1 = o.z,
        z2 = o.z + T,
        a = PX(o.x, z1),
        b = PX(o.x + T, z1);
      if (b < -60 || a > W + 60) continue;
      const w = o.h || (o.e < wet + 85 * R(o.z + o.x) * 0.4 && o.e < wet),
        c = w && o.c !== 'deep' ? 'water' : o.c,
        sh = w ? 0.97 + 0.045 * Math.sin(t * 1.3 + o.x * 0.007 + o.z * 0.011) : o.j;
      g.fillStyle = paint(c, o.m, z1, sh);
      poly([
        a - 0.6,
        PY(0, z1) + 0.6,
        b + 0.6,
        PY(0, z1) + 0.6,
        PX(o.x + T, z2) + 0.6,
        PY(0, z2) - 0.6,
        PX(o.x, z2) - 0.6,
        PY(0, z2) - 0.6,
      ]);
    }
    /* sound rings on the sea */
    if (cx > 4000)
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.28 + i / 4) % 1,
          x = 4560,
          z = 620,
          r = q * 430;
        g.strokeStyle = `rgba(255,255,255,${(1 - q) * 0.75})`;
        g.lineWidth = 2.5;
        g.beginPath();
        for (let a = 0; a <= 40; a++) {
          const n = (a / 40) * 6.283,
            zz = Math.max(110, z + Math.sin(n) * r),
            xx = x + Math.cos(n) * r;
          a ? g.lineTo(PX(xx, zz), PY(0, zz)) : g.moveTo(PX(xx, zz), PY(0, zz));
        }
        g.stroke();
      }
    /* moving things */
    for (const o of objs) {
      if (o.k === 'car') {
        const d = (((o.o + t * o.sp) % 1240) + 1240) % 1240;
        if (o.lane < 4) {
          o.x = 2700 + d;
          o.z = [325, 685, 1045, 1405][o.lane];
        } else {
          o.x = [2835, 3195, 3555][o.lane - 4];
          o.z = 130 + d;
        }
      }
      if (o.k === 'walk') {
        const q = (o.o + t * o.sp) % 1,
          r = 420 * (1 - q) + 30;
        o.x = 2220 + Math.cos(o.a) * r * 0.75;
        o.z = Math.max(120, 480 + Math.sin(o.a) * r);
      }
    }
    S.wet = wet;
    objs.sort((a, b) => b.z - a.z);
    for (const o of objs) {
      look(o);
      const z = o.z,
        k = sc(z),
        x = PX(o.x, z);
      if (x < -160 || x > W + 160 || z < 105) continue;
      const m = o.m,
        y = PY(0, z);
      if (o.k === 'crop') {
        const h = 34 * o.s * k,
          b = Math.sin(t * 1.5 + o.x * 0.02) * h * 0.08;
        g.strokeStyle = paint(o.c, m, z);
        g.lineWidth = Math.max(1, 3.4 * k);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x, y - h * 0.6, x + b, y - h);
        g.moveTo(x, y - h * 0.25);
        g.quadraticCurveTo(x + h * 0.2, y - h * 0.75, x + h * 0.42 + b, y - h * 0.5);
        g.moveTo(x, y - h * 0.38);
        g.quadraticCurveTo(x - h * 0.2, y - h * 0.9, x - h * 0.42 + b, y - h * 0.62);
        g.stroke();
      } else if (o.k === 'tree') {
        const r = o.s * k,
          ty = y - r * 1.9;
        g.fillStyle = `rgba(6,16,31,.25)`;
        g.beginPath();
        g.ellipse(x + r * 0.5, y, r * 1.1, r * 0.4, 0, 0, 7);
        g.fill();
        g.fillStyle = paint('trunk', m, z);
        g.fillRect(x - r * 0.13, y - r * 1.2, r * 0.26, r * 1.2);
        g.fillStyle = paint('tree', m, z);
        g.beginPath();
        g.arc(x, ty, r, 0, 7);
        g.fill();
        g.fillStyle = paint('hi', m, z);
        g.beginPath();
        g.arc(x - r * 0.25, ty - r * 0.3, r * 0.52, 0, 7);
        g.fill();
        if (o.fruit) {
          g.fillStyle = paint('gold', m, z);
          for (const q of [
            [-0.5, 0.3],
            [0.1, 0.5],
            [0.55, 0.1],
            [0.2, -0.35],
          ]) {
            g.beginPath();
            g.ellipse(x + q[0] * r, ty + q[1] * r, r * 0.15, r * 0.21, 0.4, 0, 7);
            g.fill();
          }
        }
      } else if (o.k === 'house' || o.k === 'tower' || o.k === 'stall') {
        const st = o.k === 'stall',
          w = (st ? 36 : o.w) / 2,
          d = (st ? 30 : o.d) / 2,
          h = st ? 20 : o.h,
          a = z - d,
          b = z + d,
          sd = o.x > cx ? -w : w,
          L = PX(o.x - w, a),
          Q = PX(o.x + w, a),
          wall = o.k === 'tower' ? o.c : st ? 'wall2' : o.wc;
        g.fillStyle = 'rgba(6,16,31,.22)';
        poly([L, PY(0, a), Q + 14 * k, PY(0, a), PX(o.x + w, b) + 18 * k, PY(0, b), PX(o.x - w, b), PY(0, b)]);
        g.fillStyle = paint(wall, m, z, 0.74);
        if (o.k === 'house')
          poly([
            PX(o.x + sd, a),
            PY(0, a),
            PX(o.x + sd, a),
            PY(h, a),
            PX(o.x + sd, z),
            PY(h + o.r, z),
            PX(o.x + sd, b),
            PY(h, b),
            PX(o.x + sd, b),
            PY(0, b),
          ]);
        else poly([PX(o.x + sd, a), PY(0, a), PX(o.x + sd, a), PY(h, a), PX(o.x + sd, b), PY(h, b), PX(o.x + sd, b), PY(0, b)]);
        g.fillStyle = paint(wall, m, z);
        g.fillRect(L, PY(h, a), Q - L, PY(0, a) - PY(h, a));
        if (o.k === 'tower') {
          g.fillStyle = paint(wall, m, z, 1.12);
          poly([L, PY(h, a), Q, PY(h, a), PX(o.x + w, b), PY(h, b), PX(o.x - w, b), PY(h, b)]);
          const n = Math.floor(h / 17),
            ww = (Q - L) / 9;
          for (let i = 0; i < n; i++)
            for (let c = 0; c < 4; c++) {
              const on = R(o.x + i * 7 + c * 3) < 0.62;
              g.fillStyle = on
                ? paint(M.lights > 0.4 ? 'win' : 'water', Math.max(0.45 * M.lights, m), z)
                : paint(wall, m, z, 0.7);
              g.fillRect(L + ww * (1 + c * 2), PY(h - 6 - i * 17, a), ww, Math.max(1, 8 * k));
            }
        } else {
          g.fillStyle = paint(o.c, m, z, 0.8);
          const r = st ? 9 : o.r;
          poly([PX(o.x - w, z), PY(h + r, z), PX(o.x + w, z), PY(h + r, z), PX(o.x + w, b), PY(h, b), PX(o.x - w, b), PY(h, b)]);
          g.fillStyle = paint(o.c, m, z);
          poly([L - 2 * k, PY(h - 1, a), Q + 2 * k, PY(h - 1, a), PX(o.x + w, z), PY(h + r, z), PX(o.x - w, z), PY(h + r, z)]);
          if (!st) {
            g.fillStyle = paint('trunk', m, z);
            const u = (Q - L) / 7;
            g.fillRect(L + u * 3, PY(h * 0.62, a), u, PY(0, a) - PY(h * 0.62, a));
          }
        }
      } else if (o.k === 'boat') {
        const q = k * 1.2,
          bob = Math.sin(t * 1.3 + o.p) * 2 * k;
        g.fillStyle = paint('r2', m, z);
        poly([x - 26 * q, y - 10 * q + bob, x + 26 * q, y - 10 * q + bob, x + 17 * q, y + bob, x - 17 * q, y + bob]);
        g.fillStyle = paint('white', m, z);
        poly([x - 2 * q, y - 13 * q + bob, x - 2 * q, y - 58 * q + bob, x + 22 * q, y - 15 * q + bob]);
      } else if (o.k === 'car') {
        const w = 9 * k;
        if (o.x > coast(z) - 40) continue;
        g.fillStyle = paint(o.c, Math.max(0.7, m), z);
        g.fillRect(x - w, y - 7 * k, w * 2, 7 * k);
      } else {
        g.fillStyle = paint(o.c, Math.max(0.6, m), z);
        g.beginPath();
        g.arc(x, y - 9 * k, 4.2 * k, 0, 7);
        g.fill();
        g.fillRect(x - 2.6 * k, y - 6 * k, 5.2 * k, 8 * k);
      }
    }
    S.sat = S.base + Math.max(20, (edge - S.base) * 0.3);
    /* satellite and what it sees */
    {
      const X = (S.satx = PX(S.xb, 560)),
        Y = S.sat + Math.sin(t * 0.8) * 3,
        n = PY(0, 110),
        f = PY(0, far),
        l = PX(lean(110) - bw, 110),
        r = PX(lean(110) + bw, 110),
        fl = PX(lean(far) - bw, far),
        fr = PX(lean(far) + bw, far);
      s = g.createLinearGradient(0, Y, 0, H);
      const lit = '255,236,184';
      s.addColorStop(0, `rgba(${lit},.26)`);
      s.addColorStop(0.55, `rgba(${lit},.1)`);
      s.addColorStop(1, `rgba(${lit},.05)`);
      g.fillStyle = s;
      poly([X - 3, Y, X + 3, Y, Math.max(fr, X + 3), f, r, n, l, n, Math.min(fl, X - 3), f]);
      g.save();
      g.translate(X, Y);
      g.rotate(-0.18);
      g.fillStyle = '#8fcaf0';
      for (const d of [-1, 1]) {
        g.fillRect(d * 13 + (d < 0 ? -28 : 0), -8, 28, 16);
      }
      g.strokeStyle = '#1b3a63';
      g.lineWidth = 1.4;
      for (const d of [-34, -27, -20, 20, 27, 34]) {
        g.beginPath();
        g.moveTo(d, -8);
        g.lineTo(d, 8);
        g.stroke();
      }
      g.fillStyle = '#f0935a';
      g.fillRect(-9, -11, 18, 22);
      g.fillStyle = '#f4f1e4';
      g.fillRect(-13, -2, 26, 4);
      g.beginPath();
      g.arc(0, 13, 6, 0, Math.PI);
      g.fill();
      g.restore();
    }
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
