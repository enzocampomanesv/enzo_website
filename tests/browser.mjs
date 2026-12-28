// Opens the built site in the installed Chrome and checks what a visitor would do.
// Run: npm run build && npm test
import { chromium } from 'playwright-core';
import { preview } from 'astro';
import { mkdirSync } from 'node:fs';

mkdirSync('tests/shots', { recursive: true });
const server = await preview({
  root: '.',
  server: { port: 4391 },
  logLevel: 'error',
});
const base = `http://localhost:${server.port}/`;
const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0;
const ok = (name, pass, extra = '') => {
  if (!pass) failed++;
  console.log(`${pass ? 'pass' : 'FAIL'} ${name} ${pass ? '' : extra}`);
};
async function page(width, height, path = '', options = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    ...options,
  });
  const p = await context.newPage();
  p.on('pageerror', (e) => ok(`no script error (${width}x${height})`, false, e.message));
  p.on('console', (m) => m.type() === 'error' && ok(`no console error (${width}x${height})`, false, m.text()));
  await p.goto(base + (path || '?test'), { waitUntil: 'networkidle' });
  return p;
}
const stopTop = (p, i) =>
  p.evaluate((i) => {
    const s = document.querySelector('#flight'),
      n = s.querySelectorAll('.stop').length - 1;
    scrollTo({
      top: s.offsetTop + (i * (s.offsetHeight - innerHeight)) / n,
      behavior: 'instant',
    });
  }, i);

// 1. The first screen fits: greeting, satellite and ground, on many window sizes
const fits = [
  [1920, 1080],
  [1536, 730],
  [1366, 650],
  [1280, 720],
  [1024, 768],
  [1280, 560],
  [390, 844],
  [390, 660],
  [360, 640],
].map(async ([w, h]) => {
  const p = await page(w, h, '?test&hour=21');
  await p.waitForTimeout(900);
  const m = await p.evaluate(() => {
    const t = document.querySelector('.stop.on').getBoundingClientRect(),
      S = window.flight.S;
    return {
      text: t.bottom,
      sat: S.sat,
      ground: S.hz,
      h: innerHeight,
      side: document.documentElement.scrollWidth - innerWidth,
      legs: document.querySelector('.foot').getBoundingClientRect().top,
    };
  });
  ok(
    `first screen fits ${w}x${h}`,
    m.text + 12 <= m.sat && m.sat + 12 < m.ground && m.legs - m.ground > 40 && m.h - m.ground > m.h * 0.25 && m.side <= 0,
    JSON.stringify(m),
  );
  // the satellite sweeps from side to side in 15 seconds: watch one full sweep
  const [least, most] = await p.evaluate(
    () =>
      new Promise((done) => {
        const seen = [],
          id = setInterval(
            () => seen.push(window.flight.S.satx) > 155 && (clearInterval(id), done([Math.min(...seen), Math.max(...seen)])),
            100,
          );
      }),
  );
  ok(`satellite stays on screen ${w}x${h}`, least >= 44 && most <= w - 44 && most - least > w * 0.3, `${least} ${most}`);
  await p.screenshot({ path: `tests/shots/first-${w}x${h}.png` });
  await p.context().close();
});

// 2. Scrolling flies through every stop, and markers sit in the picture
const flight = (async () => {
  const p = await page(1280, 720, '?test&hour=13');
  const names = ['Hello', 'crops', 'water', 'market', 'livable', 'disappear', 'made'];
  for (let i = 0; i < names.length; i++) {
    await stopTop(p, i);
    await p.waitForTimeout(1500);
    const text = await p.locator('.stop.on').innerText();
    ok(`stop ${i} shows "${names[i]}"`, text.includes(names[i]), text);
    const pins = await p.$$eval('.pin.on span', (e) =>
      e.map((x) => x.getBoundingClientRect()).map((r) => [r.left, r.right, r.top, r.bottom].map(Math.round)),
    );
    const words = await p.evaluate(() => document.querySelector('.stop.on').getBoundingClientRect().bottom);
    if (i)
      ok(
        `markers visible at stop ${i}`,
        pins.length > 0 && pins.every(([l, r, t, b]) => l >= 0 && r <= 1280 && t >= words - 4 && b < 700),
        JSON.stringify({ words, pins }),
      );
    await p.screenshot({ path: `tests/shots/stop-${i}.png` });
  }
  await p.locator('.pin.on span').first().click();
  ok('a marker opens its project', (await p.locator('#panel article:not([hidden]) h2').innerText()) === 'Overhear');
  await p.keyboard.press('Escape');
  await p.locator('[data-leg="2"]').click();
  await p.waitForTimeout(2600);
  ok('the stop links fly there', (await p.locator('.stop.on').innerText()).includes('water'));
  // from the greeting straight to a stop: the camera takes the shortest way, and no other words come by
  for (const [leg, x] of [
    [2, 1330],
    [5, 3790],
    [1, 430],
  ]) {
    await stopTop(p, 0);
    await p.waitForTimeout(1800);
    await p.evaluate(() => {
      window.trip = [];
      const look = () => {
        window.trip.push([window.flight.S.pose[0], document.querySelector('.stop.on').dataset.stop]);
        if (window.trip.length < 1000) requestAnimationFrame(look);
      };
      look();
    });
    await p.locator(`[data-leg="${leg}"]`).click();
    await p.waitForTimeout(2800);
    const trip = await p.evaluate(() => window.trip.splice(0, 1000, ...Array(1000)));
    const xs = trip.map((t) => t[0]);
    const step = Math.max(...xs.slice(1).map((v, i) => Math.abs(v - xs[i])));
    const words = [...new Set(trip.map((t) => t[1]))].join();
    ok(
      `flies straight from the greeting to stop ${leg}`,
      Math.min(...xs) >= Math.min(2500, x) - 2 &&
        Math.max(...xs) <= Math.max(2500, x) + 2 &&
        Math.abs(xs.at(-1) - x) < 5 &&
        words === `0,${leg}` &&
        step < 500,
      JSON.stringify({ min: Math.min(...xs), max: Math.max(...xs), end: xs.at(-1), words, step }),
    );
  }
  const fps = await p.evaluate(
    () =>
      new Promise((r) => {
        let n = 0;
        const a = performance.now();
        const f = () => (++n, performance.now() - a > 1500 ? r(n / 1.5) : requestAnimationFrame(f));
        f();
      }),
  );
  console.log(`info frames per second while others run: ${fps.toFixed(0)}`);
  await p.context().close();
})();

// 3. Every project opens, and the three demos work
const panel = (async () => {
  const p = await page(1280, 800);
  const slugs = await p.$$eval('.tile', (t) => t.map((x) => x.dataset.open));
  ok('twelve projects', slugs.length === 12);
  for (const s of slugs) {
    await p.locator(`.tile[data-open="${s}"]`).click();
    ok(
      `opens ${s}`,
      (await p.locator('#panel article:not([hidden])').getAttribute('data-project')) === s && p.url().endsWith('#' + s),
    );
    await p.screenshot({ path: `tests/shots/panel-${s}.png` });
    await p.locator('.close').click();
    await p
      .waitForFunction(() => !location.hash, null, { timeout: 2000 })
      .catch(() => ok(`closing ${s} cleans the address`, false));
  }
  await p.locator('.tile[data-open="ai-voters"]').click();
  for (let i = 0; i < 6; i++) await p.locator('.pick').first().click();
  ok('voter ranks 12 places', (await p.locator('.rank li').count()) === 12);
  await p.screenshot({ path: 'tests/shots/panel-ranked.png' });
  await p.getByRole('button', { name: 'Start again' }).click();
  for (let i = 0; i < 6; i++) await p.locator('[data-skip]').click();
  ok('voter handles skipping', (await p.locator('#panel').innerText()).includes('learned nothing'));
  await p.locator('.close').click();
  await p.locator('.tile[data-open="radar-change-detection"]').click();
  const cleared = () => p.locator('.block.cleared').count();
  const says = () => p.locator('[data-says]').innerText();
  await p.locator('#pass').fill('17');
  ok('radar before the demolition', !(await cleared()) && (await says()).includes('standing'));
  await p.locator('#pass').press('ArrowRight');
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'tests/shots/panel-radar.png' });
  ok('radar after the demolition', (await cleared()) && (await says()).startsWith('Pass 18 of 28. The houses are gone'));
  ok('radar card has no button that looks idle', !(await p.locator('[data-project="radar-change-detection"] button').count()));
  await p.locator('.close').click();
  await p.locator('.tile[data-open="overhear"]').click();
  await p.getByRole('button', { name: 'Shinjuku' }).click();
  await p.locator('[data-play]').click();
  await p
    .waitForFunction(() => document.querySelector('[data-play]').textContent === 'Stop', null, { timeout: 8000 })
    .catch(() => ok('sound starts', false));
  const drawn = () => p.locator('[data-now]').getAttribute('d');
  const early = (await drawn()).length;
  await p.waitForTimeout(2500);
  ok('sound moves along', (await drawn()).length > early);
  await p.getByRole('button', { name: 'Venice' }).click();
  await p
    .waitForFunction(() => document.querySelector('[data-play]').textContent === 'Stop', null, { timeout: 8000 })
    .catch(() => ok('changing place keeps playing', false));
  ok('loudness is drawn', ((await p.locator('[data-all]').getAttribute('d')) ?? '').length > 100);
  await p.screenshot({ path: 'tests/shots/panel-overhear.png' });
  await p.locator('.close').click();
  await p.waitForTimeout(200);
  ok('closing stops the sound', (await p.locator('[data-play]').textContent()) === 'Play');
  await p.goto(base + '#city-flood-maps');
  await p.reload();
  ok(
    'a link straight to a project works',
    (await p.locator('#panel article:not([hidden]) h2').innerText()) === 'City flood maps',
  );
  await p.context().close();
})();

// 4. Hours, themes, phone, reduced motion, full page
const looks = (async () => {
  for (const h of [6.4, 9, 13, 18.8, 20.3]) {
    const p = await page(1280, 720, `?test&hour=${h}`);
    await p.waitForTimeout(700);
    ok(
      `clock says ${h}`,
      (await p.locator('#time').innerText()).includes(String(Math.floor(h) > 12 ? Math.floor(h) - 12 : Math.floor(h))),
    );
    await p.screenshot({ path: `tests/shots/hour-${h}.png` });
    await p.context().close();
  }
  const night = await page(1280, 720, '?test&hour=22');
  ok('dark at night', (await night.locator('html').getAttribute('data-theme')) === 'dark');
  await night.context().close();
  const f = await page(1280, 720, '?test&hour=11');
  ok('light by day', (await f.locator('html').getAttribute('data-theme')) === 'light');
  await f.screenshot({ path: 'tests/shots/full.png', fullPage: true });
  ok('email link', (await f.locator('#contact a[href^="mailto:"]').count()) === 1);
  await f.locator('#cv').screenshot({ path: 'tests/shots/jobs.png' });
  ok('seven jobs and degrees', (await f.locator('.post').count()) === 7);
  await f.locator('#theme').click();
  ok('the visitor can choose dark by day', (await f.locator('html').getAttribute('data-theme')) === 'dark');
  await f.reload();
  ok('and it is remembered', (await f.locator('html').getAttribute('data-theme')) === 'dark');
  await f.locator('#theme').click();
  ok('light theme', (await f.locator('html').getAttribute('data-theme')) === 'light');
  await f.locator('#projects').scrollIntoViewIfNeeded();
  await f.locator('#world').screenshot({ path: 'tests/shots/world-light.png' });
  await f.context().close();
  const cv = await page(1280, 900, 'cv/');
  ok('CV has no private details', !/\+31|\+63|9\.04/.test(await cv.locator('body').innerText()));
  await cv.screenshot({ path: 'tests/shots/cv.png', fullPage: true });
  await cv.pdf({ path: 'tests/shots/cv.pdf', preferCSSPageSize: true });
  await cv.getByRole('link', { name: 'AI-voters' }).click();
  await cv.waitForSelector('#panel[open]');
  ok('CV links open the project', (await cv.locator('#panel article:not([hidden]) h2').innerText()) === 'AI-voters');
  await cv.context().close();
  // the longer project pages, reached from a panel
  const s = await page(1280, 900);
  await s.locator('.tile[data-open="city-to-city-transfer"]').click();
  await s.getByRole('link', { name: 'What we did and found' }).click();
  await s.waitForURL('**/projects/city-to-city-transfer/');
  ok('panel leads to the longer page', (await s.locator('h1').innerText()) === 'City-to-city transfer');
  ok('transfer table has 42 results', (await s.locator('.grid tbody td:not(.same)').count()) === 42);
  await s.context().close();
  for (const slug of ['ai-voters', 'city-to-city-transfer', 'data-quality-check']) {
    for (const [w, h] of [
      [1280, 900],
      [360, 700],
    ]) {
      const q = await page(w, h, `projects/${slug}/`);
      ok(`${slug} fits ${w}`, await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const cut = () => [...document.querySelectorAll('.scroll')].some((e) => e.scrollWidth > e.clientWidth);
      ok(`${slug} shows its whole table at ${w}`, !(await q.evaluate(cut)));
      const image = await q.locator('meta[property="og:image"]').getAttribute('content');
      ok(`${slug} has a share picture`, (await q.request.get(base + new URL(image).pathname.slice(1))).ok());
      await q.screenshot({ path: `tests/shots/${slug}-${w}.png`, fullPage: true });
      if (w > 1000) {
        await q.locator('#theme').click();
        await q.locator('figure').screenshot({ path: `tests/shots/${slug}-light.png` });
      }
      await q.context().close();
    }
  }
  const cp = await page(360, 700, 'cv/');
  ok('CV fits a phone', await cp.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await cp.screenshot({ path: 'tests/shots/cv-phone.png' });
  await cp.context().close();
  const m = await page(390, 780, '?test&hour=13', {
    hasTouch: true,
    isMobile: true,
  });
  await stopTop(m, 4);
  await m.waitForTimeout(1500);
  await m.screenshot({ path: 'tests/shots/phone-stop.png' });
  await m.locator('.stop.on .open').first().tap();
  await m.waitForTimeout(300);
  await m.screenshot({ path: 'tests/shots/phone-panel.png' });
  // a tap right after opening, while the script is still on a slow connection
  const slow = await page(390, 780, 'cv/', { hasTouch: true, isMobile: true });
  await slow.route('**/demos.*.js', async (r) => (await new Promise((d) => setTimeout(d, 1200)), r.continue()));
  await slow.goto(base + '#overhear');
  await slow.locator('[data-play]').tap();
  ok(
    'an early tap is not lost',
    await slow
      .waitForFunction(() => document.querySelector('[data-play]').textContent === 'Stop', null, { timeout: 8000 })
      .then(
        () => true,
        () => false,
      ),
  );
  await slow.context().close();
  await m.goto(base + '#cv');
  await m.locator('#cv').screenshot({ path: 'tests/shots/jobs-phone.png' });
  ok('phone has no sideways scroll', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await m.context().close();
  const c = await page(1280, 720, '', { reducedMotion: 'reduce' });
  await stopTop(c, 3);
  await c.waitForTimeout(300);
  await c.screenshot({ path: 'tests/shots/still.png' });
  ok('reduced motion still reaches stops', (await c.locator('.stop.on').innerText()).includes('market'));
  await c.context().close();
})();

await Promise.all([...fits, flight, panel, looks]).catch((e) => ok('run completed', false, e.message));
await browser.close();
await server.stop();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
