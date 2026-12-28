// The three things you can try inside a project. Loaded the first time one is opened.
import { wave, f1, dot } from '../lib/draw.js';
import { SP, TOWN, DUEL, X4, dotp, learn, SAY, alt } from '../lib/voter.js';
import loudness from '../data/loudness.json';

const $ = (q, el) => el.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function sound(root) {
  let place = 'venice';
  let at = -1;
  let timer;
  const play = $('[data-play]', root);
  const draw = () => {
    $('[data-all]', root).setAttribute('d', wave(loudness[place], 71));
    $('[data-now]', root).setAttribute('d', wave(loudness[place], at));
    play.textContent = at >= 0 ? 'Stop' : 'Play';
  };
  const stop = () => {
    clearInterval(timer);
    at = -1;
    draw();
  };
  root.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-place]');
    if (chip) {
      place = chip.dataset.place;
      root.querySelectorAll('[data-place]').forEach((c) => c.setAttribute('aria-pressed', c === chip));
      $('[data-where]', root).textContent = chip.dataset.line;
      stop();
    } else if (e.target === play) {
      if (at >= 0) return stop();
      at = calm.matches ? 71 : 0;
      draw();
      if (!calm.matches) timer = setInterval(() => (++at > 71 ? stop() : draw()), 110);
    }
  });
  addEventListener('panel-closed', stop);
  draw();
}

const ECHO = [74, 79, 71, 77, 82, 75, 70, 78, 76, 81, 73, 77, 80, 72, 78, 75, 79, 41, 36, 43, 38, 34, 40, 37, 42, 35, 39, 36];
const GONE = 17;
export function radar(root) {
  const input = $('#pass', root);
  const button = $('[data-check]', root);
  const says = $('[data-says]', root);
  const x = (i) => 28 + (i * 584) / 27;
  const y = (v) => 290 - v * 3;
  const set = (name, d) => $(`[data-${name}]`, root).setAttribute('d', d || 'M0 0');
  const draw = (known) => {
    const dots = (keep) => ECHO.map((v, i) => (keep(i) ? dot(x(i), y(v)) : '')).join('');
    set('bar', `M${f1(x(input.value - 1))} 24V276`);
    set('line', ECHO.map((v, i) => (i ? 'L' : 'M') + f1(x(i)) + ' ' + y(v)).join(''));
    set(
      'dots',
      dots((i) => !known || i < GONE),
    );
    set(
      'gone',
      dots((i) => known && i >= GONE),
    );
    button.textContent = `After pass ${input.value}`;
    says.textContent = !known
      ? ''
      : +input.value === GONE
        ? 'Yes. The echo never came back.'
        : `Not quite. It dropped after pass ${GONE}.`;
  };
  input.addEventListener('input', () => draw(false));
  button.addEventListener('click', () => draw(true));
  draw(false);
}

const townSvg = (t) =>
  `<svg viewBox="0 0 480 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-9 -9H490V350H-9z" fill="var(--ground)"/><g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${t.rv}" stroke="var(--road)" stroke-width="${t.rw}"/><path d="${t.riv}" stroke="var(--river)" stroke-width="46"/><path d="${t.rh}" stroke="var(--road)" stroke-width="${t.rw}"/></g><path d="${t.sh}" fill="#06101f" fill-opacity=".38"/><path d="${t.h1}" fill="var(--orange-roof)"/><path d="${t.h2}" fill="var(--cream-roof)"/><path d="${t.h3}" fill="var(--brick)"/><path d="${t.hd}" fill="#3a1408" fill-opacity=".2"/><path d="${t.ts}" fill="#06101f" fill-opacity=".3"/><path d="${t.tr}" fill="var(--tree)"/><path d="${t.th}" fill="var(--tree-light)"/></svg>`;

export function voter(root) {
  const box = $('[data-demo]', root);
  let turn, won, hits, tries, said;
  const reset = () => {
    turn = hits = tries = 0;
    won = [];
    said = 'Click the one you prefer. A small model learns from your answers.';
    draw();
  };
  const choose = (a, b) => {
    const w = learn(won);
    const lead = dotp(w, X4(SP[a])) - dotp(w, X4(SP[b]));
    const guessed = won.length >= 2 && Math.abs(lead) > 0.02;
    won.push([a, b]);
    if (guessed) {
      tries++;
      if (lead > 0) hits++;
    }
    said = guessed
      ? lead > 0
        ? 'The model guessed you would pick that.'
        : 'The model guessed the other one.'
      : won.length < 2
        ? 'The model is still getting to know you.'
        : 'The model had no guess for that one.';
    turn++;
    draw();
  };
  const draw = () => {
    if (turn < DUEL.length) {
      const [a, b] = DUEL[turn];
      box.innerHTML = `<h3>Which one would you rather live in?</h3><div class="duo">${[a, b].map((i) => `<button type="button" class="pick" aria-label="${alt(SP[i])}">${townSvg(TOWN[i])}</button>`).join('')}</div><p class="row"><span aria-live="polite"><strong>${turn + 1} of ${DUEL.length}.</strong> ${said}</span><button type="button" class="chip" data-skip>I can't choose</button></p>`;
      const [left, right] = box.querySelectorAll('.pick');
      left.onclick = () => choose(a, b);
      right.onclick = () => choose(b, a);
      $('[data-skip]', box).onclick = () => {
        turn++;
        said = 'Skipped.';
        draw();
      };
      if (turn) left.focus({ preventScroll: true });
      return;
    }
    const w = learn(won);
    const top = w.map((v, i) => [Math.abs(v), SAY[i][v > 0 ? 0 : 1]]).sort((p, q) => q[0] - p[0]);
    const rank = SP.map((q, i) => [i, dotp(w, X4(q))]).sort((p, q) => q[1] - p[1]);
    box.innerHTML = won.length
      ? `<h3 tabindex="-1">This is your own AI-voter.</h3><p>From ${won.length} ${won.length === 1 ? 'choice' : 'choices'}, the model thinks you like ${top[0][1]} and ${top[1][1]}.${tries ? ` It guessed ${hits} of ${tries} right along the way.` : ''} This is how it would order all twelve places for you.</p><ol class="rank">${rank.map(([i], n) => `<li>${townSvg(TOWN[i])}${n === 0 ? 'Your best match' : n === 11 ? 'Your last choice' : n + 1}</li>`).join('')}</ol>`
      : '<h3 tabindex="-1">No winner this time.</h3><p>You skipped every pair, so the model learned nothing.</p>';
    box.insertAdjacentHTML('beforeend', '<p><button type="button" class="main">Start again</button></p>');
    $('.main', box).onclick = reset;
    $('h3', box).focus({ preventScroll: true });
  };
  reset();
}
