// The time of day, for the landscape (visitor's clock) and the world map (real sunlight right now).
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// hour, sky at the top, sky at the horizon, unseen land, far land, stars, city lights
const HOURS = [
  [0, '#0c1a30', '#27507f', '#15294a', '#1a3358', 1, 1],
  [5, '#0c1a30', '#27507f', '#15294a', '#1a3358', 1, 1],
  [6.3, '#2b3767', '#e79a80', '#3a4069', '#4a4c74', 0.25, 0.8],
  [8, '#1c5288', '#a9cfe6', '#3a658f', '#4c7a9f', 0, 0],
  [12, '#15508a', '#8cc4ea', '#3b6d99', '#4b7ea8', 0, 0],
  [17, '#1c5088', '#b5cfdc', '#3a658f', '#4c7a9f', 0, 0],
  [19, '#33306a', '#f0945f', '#3b3763', '#4d4270', 0.15, 0.8],
  [20.5, '#141f42', '#5a5488', '#1c2b50', '#263962', 0.8, 1],
  [22, '#0c1a30', '#27507f', '#15294a', '#1a3358', 1, 1],
  [24, '#0c1a30', '#27507f', '#15294a', '#1a3358', 1, 1],
].map(([h, top, hor, dim, ground, stars, lights]) => ({
  h,
  top: hex(top),
  hor: hex(hor),
  dim: hex(dim),
  ground: hex(ground),
  stars,
  lights,
}));

export const clock = (d = new Date()) => d.getHours() + d.getMinutes() / 60;

export function skyAt(hour) {
  const i = Math.max(0, HOURS.findIndex((k) => k.h > hour) - 1);
  const a = HOURS[i];
  const b = HOURS[i + 1];
  const t = (hour - a.h) / (b.h - a.h);
  const n = (k) => a[k] + (b[k] - a[k]) * t;
  const c = (k) => mix(a[k], b[k], t);
  return { top: c('top'), hor: c('hor'), dim: c('dim'), ground: c('ground'), stars: n('stars'), lights: n('lights') };
}

// Where the sun or the moon stands: x from 0 (rising) to 1 (setting), up from 0 (horizon) to 1.
export function discAt(hour) {
  const sun = hour >= 6 && hour < 19.5;
  const t = sun ? (hour - 6) / 13.5 : ((hour - 19.5 + 24) % 24) / 10.5;
  return { sun, x: t, up: Math.sin(Math.PI * t) };
}

// The point on Earth with the sun straight above it, good to about a degree.
export function subsolar(date = new Date()) {
  const rad = Math.PI / 180;
  const n = date / 864e5 - 10957.5; // days since 1 January 2000, 12:00 UTC
  const g = (357.529 + 0.98560028 * n) * rad;
  const q = 280.459 + 0.98564736 * n;
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = 23.439 * rad;
  const lat = Math.asin(Math.sin(e) * Math.sin(l)) / rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / rad;
  const gmst = 280.46062 + 360.98564737 * n;
  const lon = ((((ra - gmst + 180) % 360) + 360) % 360) - 180;
  return { lat, lon };
}

// Equal Earth projection, the same one the world map was drawn with.
const A = [1.340264, -0.081106, 0.000893, 0.003796];
export function equalEarth(lon, lat) {
  const t = Math.asin((Math.sqrt(3) / 2) * Math.sin((lat * Math.PI) / 180));
  const t2 = t * t;
  const t6 = t2 ** 3;
  return [
    (2 * Math.sqrt(3) * ((lon * Math.PI) / 180) * Math.cos(t)) /
      (3 * (9 * A[3] * t6 * t2 + 7 * A[2] * t6 + 3 * A[1] * t2 + A[0])),
    t * (A[3] * t6 * t2 + A[2] * t6 + A[1] * t2 + A[0]),
  ];
}
const K = (1200 / (2 * equalEarth(180, 0)[0])) * 1.04;
const TOP = equalEarth(0, 75)[1];
export const toMap = (lon, lat) => {
  const [x, y] = equalEarth(lon, lat);
  return [600 + K * x, K * (TOP - y) + 8];
};

// Outline of the half of the Earth where it is night. It runs on past the map's edge, so it also covers
// the open sea drawn on either side.
const EDGE = 540;
export function nightPath(date) {
  const s = subsolar(date);
  const rad = Math.PI / 180;
  const tilt = Math.abs(s.lat) < 0.1 ? 0.1 : s.lat;
  const pts = [];
  for (let lon = -EDGE; lon <= EDGE; lon += 2)
    pts.push([lon, Math.atan(-Math.cos((lon - s.lon) * rad) / Math.tan(tilt * rad)) / rad]);
  const pole = tilt > 0 ? -90 : 90;
  for (let lat = pts.at(-1)[1]; Math.abs(lat - pole) > 3; lat += Math.sign(pole - lat) * 3) pts.push([EDGE, lat]);
  pts.push([EDGE, pole], [-EDGE, pole]);
  for (let lat = pole; Math.abs(lat - pts[0][1]) > 3; lat += Math.sign(pts[0][1] - lat) * 3) pts.push([-EDGE, lat]);
  return (
    'M' +
    pts
      .map(([lon, lat]) =>
        toMap(lon, lat)
          .map((v) => v.toFixed(1))
          .join(' '),
      )
      .join('L') +
    'z'
  );
}
