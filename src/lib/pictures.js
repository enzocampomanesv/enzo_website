import world from '../data/world.json';
import { cities, score } from '../data/transfer.js';
import { toMap } from './daylight.js';
import { ring, range, rnd } from './draw.js';

// Project pictures, 640 by 360. Drawn as dots and hairlines, the way measurements look before they become a map:
// lines = quiet lines, faint = quiet dots, dots = main dots, mark = lines in the project's colour,
// hot = dots in the project's colour, path = the line that draws itself when you point at the picture.
const R0 = Math.round;
const spot = (x, y) => `M${R0(x)} ${R0(y)}h0`;
const join = (n, f) => range(n).map(f).join('');
const curve = (n, f) =>
  'M' +
  range(n)
    .map((i) => f(i).map(R0).join(' '))
    .join('L');
const bump = (x, y, a, b, r) => Math.exp(-(((x - a) / r) ** 2 + ((y - b) / (r * 0.6)) ** 2));

// Which places of a grid are land, read from the outline of the world map
const land = world.land
  .split('M')
  .filter(Boolean)
  .map((r) =>
    r
      .replace('z', '')
      .split(/[Ll]/)
      .map((p) => p.trim().split(/[ ,]+/).map(Number)),
  );
const onLand = (x, y) => {
  let inside = false;
  for (const r of land)
    for (let i = 0, j = r.length - 1; i < r.length; j = i++)
      if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0])
        inside = !inside;
  return inside;
};
const PLACE = {
  Accra: [-0.2, 5.6],
  Tema: [0, 5.7],
  Nairobi: [36.8, -1.3],
  Kisumu: [34.8, -0.1],
  Beira: [34.9, -19.8],
  Chimoio: [33.5, -19.1],
  Mumbai: [72.9, 19.1],
};

export const ART = {
  // Overhear: the ground as rows of sound, loud around the marked place
  place: () => {
    const row = (r, x) => {
      const y = 112 + r * 11.5,
        loud = bump(x, r, 330, 11, 120) + Math.exp(-(((r - 11) / 5) ** 2)) * Math.exp(-(((x - 330) / 120) ** 2));
      return (
        y - loud * 46 * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.17 + r * 2.1) * Math.sin(x * 0.061 + r))) - 4 * rnd(r * 91 + x)
      );
    };
    const rows = (rs) => rs.map((r) => curve(86, (i) => [40 + i * 6.6, row(r, 40 + i * 6.6)])).join('');
    return {
      lines: rows(range(20).filter((r) => r !== 11)),
      mark: rows([11]) + 'M330 232V70' + ring(330, 56, 14),
      hot: spot(330, 56),
    };
  },
  // Atlas on YouTube: contour lines that make a play sign
  film: () => ({
    lines: join(11, (i) => {
      const r = 34 + i * 24,
        w = (a) => r * (1 + 0.05 * Math.sin(a * 3 + i * 0.5) + (0.5 * Math.cos(3 * a) * 0.36) / (1 + i * 0.16));
      return curve(73, (k) => [
        310 + Math.cos((k * Math.PI) / 36) * w((k * Math.PI) / 36),
        180 + Math.sin((k * Math.PI) / 36) * w((k * Math.PI) / 36),
      ]);
    }),
    mark: 'M296 154L342 180L296 206z',
  }),
  // City-to-city transfer: the seven cities where they are, and how well each pair of models carries over
  swap: () => {
    const k = 1.42,
      [ox, oy] = toMap(38, 1),
      at = (n) => {
        const [x, y] = toMap(...PLACE[n]);
        return [320 + (x - ox) * k, 180 + (y - oy) * k];
      };
    const dots = [];
    for (let x = 8; x < 640; x += 11)
      for (let y = 8; y < 360; y += 11) if (onLand(ox + (x - 320) / k, oy + (y - 180) / k)) dots.push(spot(x, y));
    const arc = (a, b) => {
      const [p, q] = [at(a), at(b)];
      return `M${p.map(R0).join(' ')}Q${R0((p[0] + q[0]) / 2)} ${R0((p[1] + q[1]) / 2 - 0.42 * Math.hypot(p[0] - q[0], p[1] - q[1]))} ${q.map(R0).join(' ')}`;
    };
    const pairs = cities.flatMap((a, i) =>
      cities.slice(i + 1).map((b, j) => [a, b, (score[i][i + 1 + j] + score[i + 1 + j][i]) / 2]),
    );
    return {
      faint: dots.join(''),
      lines: pairs
        .filter((p) => p[2] < 0.15)
        .map((p) => arc(p[0], p[1]))
        .join(''),
      mark: pairs
        .filter((p) => p[2] >= 0.15)
        .map((p) => arc(p[0], p[1]))
        .join(''),
      hot: cities.map((n) => spot(...at(n))).join(''),
    };
  },
  // Data quality check: records in a table, some with something missing
  check: () => {
    const all = range(16).flatMap((r) =>
      range(34).map((c) => [26 + c * 17.8, 28 + r * 20.2, rnd(r * 13.1 + c * 5.7) + (c % 9 === 4 ? -0.16 : 0)]),
    );
    return {
      dots: all
        .filter((p) => p[2] > 0.13)
        .map((p) => spot(p[0], p[1]))
        .join(''),
      mark: all
        .filter((p) => p[2] <= 0.13)
        .map((p) => `M${R0(p[0] - 5)} ${R0(p[1] - 5)}h10v10h-10z`)
        .join(''),
    };
  },
  // Food flows in Rwanda: slow ground as close contour lines, and the quickest way around it
  truck: () => ({
    lines: join(22, (r) =>
      curve(66, (i) => {
        const x = i * 10 - 5,
          y = r * 17.5;
        return [x, y - 58 * bump(x, y, 210, 130, 120) + 52 * bump(x, y, 440, 250, 130) - 5 * Math.sin(x / 60 + r * 0.4)];
      }),
    ),
    mark: 'M46 292C150 292 176 262 262 236S330 150 402 142S520 126 594 58',
    hot: spot(46, 292) + spot(262, 236) + spot(402, 142) + spot(594, 58),
  }),
  // Food access in Ethiopia: 486 communities, brighter when a market is near
  bowl: () => {
    const m = [
        [214, 150],
        [446, 222],
        [360, 74],
      ],
      p = range(486)
        .map((i) => {
          const k = m[i % 3],
            a = rnd(i * 3.3) * 6.283,
            r = 34 + 290 * rnd(i * 8.9) ** 1.25;
          return i % 5
            ? [k[0] + Math.cos(a) * r * 1.15, k[1] + Math.sin(a) * r * 0.72]
            : [18 + rnd(i * 2.1) * 604, 16 + rnd(i * 6.7) * 328];
        })
        .map(([x, y]) => [
          Math.abs(x) % 1264 > 632 ? 1264 - (Math.abs(x) % 1264) : Math.abs(x) + 4,
          y < 8 ? 16 - y : y > 352 ? 704 - y : y,
        ]),
      near = (q) => Math.min(...m.map((k) => Math.hypot(q[0] - k[0], q[1] - k[1])));
    return {
      lines: m.map((k) => [44, 88].map((r) => ring(...k, r)).join('')).join(''),
      faint: p
        .filter((q) => near(q) >= 88)
        .map((q) => spot(...q))
        .join(''),
      dots: p
        .filter((q) => near(q) < 88)
        .map((q) => spot(...q))
        .join(''),
      mark: m.map(([x, y]) => `M${x - 7} ${y}h14M${x} ${y - 7}v14`).join(''),
    };
  },
  // Mango pest spotting: a mango in stipple, with the frame a photo model puts around the damage
  bug: () => {
    const outline =
      'M262 92C334 66 420 108 448 188C470 252 436 304 374 306C330 307 300 288 262 270C212 246 186 208 196 158C202 124 230 104 262 92z';
    // the outline as points, to know what is inside and how far from the edge
    const n = outline.match(/-?\d+/g).map(Number),
      edge = [];
    for (let i = 0; i + 7 < n.length; i += 6)
      range(24).forEach((k) => {
        const t = k / 24,
          b = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
        edge.push([0, 1].map((c) => b.reduce((v, w, q) => v + w * n[i + q * 2 + c], 0)));
      });
    const inside = (x, y) =>
      edge.reduce((v, p, i) => {
        const q = edge[(i + 1) % edge.length];
        return p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0] ? !v : v;
      }, false);
    const dark = [];
    range(5200).forEach((i) => {
      const x = 186 + rnd(i * 1.37) * 280,
        y = 76 + rnd(i * 7.7) * 236;
      if (!inside(x, y)) return;
      const d = Math.min(...edge.map((p) => Math.hypot(p[0] - x, p[1] - y))),
        shade = 0.08 + 0.5 * Math.exp(-d / 26) + 0.34 * Math.max(0, (x - 250) / 210 + (y - 190) / 150);
      if (rnd(i * 4.1) < shade * 0.62 && Math.hypot(x - 366, y - 196) > 34) dark.push(spot(x, y));
    });
    return {
      lines: outline + 'M262 92C254 76 256 58 266 44M264 70C282 46 316 36 346 48C332 74 298 86 264 70z',
      dots: dark.join(''),
      hot: range(30)
        .map((i) => spot(366 + Math.cos(i * 2.4) * Math.sqrt(i) * 4.6, 196 + Math.sin(i * 2.4) * Math.sqrt(i) * 4.2))
        .join(''),
      mark: 'M322 170v-18h18M392 152h18v18M410 222v18h-18M340 240h-18v-18',
    };
  },
  // City flood maps: a grid of heights, with the low part along the river under water
  wave: () => {
    const wet = [[], [], []],
      dry = [];
    for (let y = 12; y < 356; y += 13)
      for (let x = 12; x < 636; x += 13) {
        const d =
          Math.abs(x - 320 - 120 * Math.sin(y / 74) - 26 * Math.sin(y / 29)) / 100 +
          0.32 * Math.sin(x / 47 + y / 61) +
          0.2 * rnd(x * 3.1 + y);
        if (d < 0.95) wet[d < 0.3 ? 2 : d < 0.62 ? 1 : 0].push(spot(x, y));
        else dry.push(spot(x, y));
      }
    return { faint: dry.join(''), hot: wet[0].join(''), hot2: wet[1].join(''), hot3: wet[2].join('') };
  },
  // Crops in LiDAR: a slice through a scan, trees above and ground below
  tree: () => {
    const low = [],
      high = [];
    const T = [
      [84, 150, 58],
      [186, 96, 70],
      [292, 166, 50],
      [398, 78, 76],
      [506, 132, 60],
      [590, 180, 44],
    ];
    range(420).forEach((i) =>
      low.push(
        spot(8 + rnd(i * 1.7) * 624, 306 + 6 * Math.sin(i) + rnd(i * 5.3) * 8 - 10 * Math.sin((rnd(i * 1.7) * 624) / 110)),
      ),
    );
    T.forEach(([x, top, r], t) =>
      range(230).forEach((i) => {
        const a = rnd(i * 2.3 + t * 31) * 6.283,
          v = rnd(i * 6.1 + t * 17) ** 1.5,
          h = (290 - top) * 0.62;
        high.push(
          spot(
            x + Math.cos(a) * r * Math.sqrt(1 - (1 - v) ** 2 * 0.98) * (0.55 + 0.5 * rnd(i + t)),
            top + v * h + 7 * Math.sin(a * 3),
          ),
        );
      }),
    );
    return { lines: join(13, (i) => `M320 -40L${i * 56 - 16} 312`), dots: low.join(''), hot: high.join('') };
  },
};
