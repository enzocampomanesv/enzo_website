// Measures how even the flight is while someone turns a mouse wheel. Run: npm run build && node tests/smooth.mjs
import { chromium } from 'playwright-core';
import { preview } from 'astro';
const server = await preview({ root: '.', server: { port: 4392 }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome' });
const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(`http://localhost:${server.port}/?test&hour=13`, { waitUntil: 'networkidle' });
const span = await p.evaluate(() => (document.querySelector('#flight').offsetHeight - innerHeight) / 5);
await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), span);
await p.waitForTimeout(1500);
await p.evaluate(() => {
  window.log = [];
  const f = (t) => (log.push([t, window.flight.S.pose[0], window.flight.S.hz]), requestAnimationFrame(f));
  requestAnimationFrame(f);
});
await p.mouse.move(900, 600);
for (let i = 0; i < Math.round((span * 3) / 100); i++) {
  await p.mouse.wheel(0, 100);
  await p.waitForTimeout(140);
}
await p.waitForTimeout(1200);
const r = await p.evaluate(() => {
  const L = window.log,
    v = [],
    gaps = [];
  for (let i = 1; i < L.length; i++) {
    const dt = (L[i][0] - L[i - 1][0]) / 1000;
    if (dt <= 0) continue;
    gaps.push(dt * 1000);
    v.push({ dt, x: (L[i][1] - L[i - 1][1]) / dt, h: (L[i][2] - L[i - 1][2]) / dt });
  }
  const max = (a) => Math.max(...a),
    moving = v.filter((s) => Math.abs(s.x) > 5);
  const jumps = v.slice(1).map((s, i) => Math.abs(s.x - v[i].x));
  gaps.sort((a, b) => a - b);
  return {
    'top speed': Math.round(max(v.map((s) => Math.abs(s.x)))),
    'average speed': Math.round(moving.reduce((s, q) => s + Math.abs(q.x), 0) / moving.length),
    'biggest change of speed between two frames': Math.round(max(jumps)),
    'horizon top speed (px/s)': Math.round(max(v.map((s) => Math.abs(s.h)))),
    'frame time median / 95% (ms)': [0.5, 0.95].map((q) => +gaps[Math.floor(gaps.length * q)].toFixed(1)).join(' / '),
  };
});
const draw = await p.evaluate(() => {
  const S = window.flight.S,
    a = performance.now();
  for (let i = 0; i < 60; i++) window.flight.frame(S.last + 16);
  return (performance.now() - a) / 60;
});
console.log({ ...r, 'script time per frame (ms)': +draw.toFixed(1) });
await browser.close();
await server.stop();
process.exit(0);
