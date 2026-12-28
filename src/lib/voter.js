// A tiny AI-voter: a Bradley-Terry model on four features, learned from left-or-right choices.
import { town } from './draw.js';
/* twelve made-up places */
const SP = [
  [0.95, 0.1, 0.2, 0],
  [0.1, 0.95, 0.15, 0],
  [0.55, 0.35, 1, 1],
  [0.12, 0.55, 1, 0],
  [0.75, 0.75, 0.3, 1],
  [0.3, 0.2, 1, 0],
  [0.9, 0.65, 1, 0],
  [0.15, 0.35, 0.25, 1],
  [0.5, 0.9, 1, 1],
  [0.65, 0.45, 0.1, 0],
  [0.05, 0.8, 1, 0],
  [1, 0.25, 0.7, 1],
].map((q, i) => ({ t: q[0], d: q[1], o: q[2], w: q[3], s: i + 1 }));
const TOWN = SP.map(town),
  DUEL = [
    [0, 3],
    [8, 5],
    [9, 2],
    [6, 7],
    [4, 10],
    [11, 1],
  ];
const X4 = (q) => [q.t - 0.5, 0.5 - q.d, q.o - 0.5, q.w - 0.5],
  dotp = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
/* Bradley-Terry on four features: how likely is the picked place to beat the other one */
const learn = (ps) => {
  let w = [0, 0, 0, 0];
  for (let n = 0; n < 400; n++) {
    const g = w.map((v) => -0.35 * v);
    ps.forEach(([a, b]) => {
      const e = X4(SP[a]).map((v, i) => v - X4(SP[b])[i]),
        p = 1 / (1 + Math.exp(-dotp(w, e)));
      e.forEach((v, i) => (g[i] += (1 - p) * v));
    });
    w = w.map((v, i) => v + 0.3 * g[i]);
  }
  return w;
};
const SAY = [
  ['more trees', 'fewer trees'],
  ['more space between houses', 'houses close together'],
  ['straight streets', 'winding streets'],
  ['a river nearby', 'no river'],
];
const alt = (q) =>
  'Pick this place: ' +
  [
    q.t > 0.5 ? 'many trees' : 'few trees',
    q.d > 0.5 ? 'houses close together' : 'space between houses',
    q.o > 0.5 ? 'straight streets' : 'winding streets',
    q.w ? 'a river' : 'no river',
  ].join(', ');
export { SP, TOWN, DUEL, X4, dotp, learn, SAY, alt };
