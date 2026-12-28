import { createFlight } from '../lib/flight.js';
import { clock, nightPath, skyAt } from '../lib/daylight.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* the flight: scroll position decides where the camera is */
const section = $('#flight');
const stage = $('.stage', section);
const words = $$('.stop', section);
const legs = $$('[data-leg]', section);
const pins = $$('.pin', section).map((el) => ({ el, stop: +el.dataset.stop, at: el.dataset.at.split(',').map(Number) }));
const flight = createFlight($('canvas', section), $('.sat', section));
const last = words.length - 1;
let current = -1;

const step = () => (section.offsetHeight - stage.offsetHeight) / last;
function onScroll() {
  const p = Math.max(0, Math.min(last, (scrollY - section.offsetTop) / step()));
  flight.S.p = p;
  if (current < 0 || calm.matches) arrive(p);
}
// The words change when the camera gets there, not when the page does
function arrive(p) {
  const now = Math.round(p);
  if (now !== current) {
    current = now;
    words.forEach((w, i) => {
      w.classList.toggle('on', i === now);
      w.inert = i !== now;
    });
    legs.forEach((l) => l.toggleAttribute('aria-current', +l.dataset.leg === now));
  }
}
// The scene needs to know where each text ends, so that the satellite and the ground fit under it.
function measure() {
  flight.S.bases = words.map((w) => w.parentElement.offsetTop + w.offsetHeight);
}
// The page jumps to its new place at once, and the camera flies there in one go.
function goTo(i, fly = true) {
  if (fly && !calm.matches) flight.hop(i);
  scrollTo({ top: section.offsetTop + i * step(), behavior: 'instant' });
}

flight.S.onmove = arrive;
flight.S.onframe = (project) => {
  const near = Math.abs(flight.S.q - current) < 0.2;
  for (const { el, stop, at } of pins) {
    const show = near && stop === current;
    el.classList.toggle('on', show);
    if (!show) continue;
    const [x, y] = project(...at);
    el.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(y, flight.S.base + 80).toFixed(1)}px)`;
  }
};
stage.addEventListener(
  'pointermove',
  (e) => e.pointerType === 'mouse' && flight.steer(e.clientX - stage.getBoundingClientRect().left),
);
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => (onScroll(), measure()));
document.fonts?.ready.then(measure);
measure();
onScroll();
flight.start();
if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) window.flight = flight;

/* time of day: the landscape follows the visitor's clock, the world map the real sun. Try ?hour=18.5 */
const asked = new URLSearchParams(location.search).get('hour');
const fixed = asked !== null && asked !== '' && +asked >= 0 && +asked < 24 ? +asked : null;
function tellTime() {
  const now = new Date();
  if (fixed !== null) now.setHours(Math.floor(fixed), Math.round((fixed % 1) * 60), 0);
  flight.S.hour = clock(now);
  document.documentElement.dataset.sky = skyAt(clock(now)).day ? 'day' : 'night';
  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  $('#time').textContent = `It's ${time} here too.`;
  $('#night').setAttribute('d', nightPath(now));
}
tellTime();
setInterval(tellTime, 30000);

/* the project panel */
const panel = $('#panel');
const ready = new Set();
addEventListener('load', () => setTimeout(() => import('./demos.js'), 1500)); // ready before most people open one
async function open(slug) {
  const article = $(`[data-project="${CSS.escape(slug)}"]`, panel);
  if (!article) return false;
  $$('article', panel).forEach((a) => (a.hidden = a !== article));
  const title = $('h2', article);
  $$('#panel-title').forEach((t) => t.removeAttribute('id'));
  title.id = 'panel-title';
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  title.focus({ preventScroll: true });
  if (location.hash !== `#${slug}`) history.replaceState(null, '', `#${slug}`);
  const demo = $('[data-demo]', article);
  if (demo && !ready.has(slug)) {
    ready.add(slug);
    // a tap that comes before the script has arrived is kept, and repeated once it has
    let early;
    const keep = (e) => (early = e.target.closest('button'));
    demo.addEventListener('click', keep);
    const demos = await import('./demos.js');
    demo.removeEventListener('click', keep);
    demos[demo.dataset.demo](article);
    if (early?.isConnected) early.click();
  }
  return true;
}
panel.addEventListener('close', () => {
  history.replaceState(null, '', location.pathname + location.search);
  dispatchEvent(new Event('panel-closed'));
});
panel.addEventListener('click', (e) => {
  if (e.target === panel || e.target.closest('.close, [data-close]')) panel.close();
});
document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-open]');
  const leg = e.target.closest('[data-leg]');
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (opener) {
    e.preventDefault();
    open(opener.dataset.open);
  } else if (leg) {
    e.preventDefault();
    goTo(+leg.dataset.leg);
  }
});
function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  const stop = words.findIndex((w) => w.id && w.id === id);
  if (stop > 0) goTo(stop, false);
  else if (id) open(id);
}
addEventListener('hashchange', fromHash);
fromHash();
