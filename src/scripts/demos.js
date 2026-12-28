// The three things you can try inside a project. Loaded the first time one is opened.
import { wave, f1, dot } from '../lib/draw.js';
import { SP, TOWN, DUEL, X4, dotp, learn, SAY, alt } from '../lib/voter.js';
import loudness from '../data/loudness.json';

const $ = (q, el) => el.querySelector(q);

// Each clip is downloaded when it is first played. Web Audio plays it, because the host
// does not serve files in parts and Safari refuses to stream audio without that.
export function sound(root) {
  let place = 'venice';
  let state = 'idle'; // idle, loading or playing
  let context, source, frame;
  const clips = {};
  const play = $('[data-play]', root);
  const where = $('[data-where]', root);
  const line = () => $(`[data-place="${place}"]`, root).dataset.line;
  const draw = (at) => {
    $('[data-all]', root).setAttribute('d', wave(loudness[place], 71));
    $('[data-now]', root).setAttribute('d', wave(loudness[place], at));
    play.textContent = { idle: 'Play', loading: 'Loading', playing: 'Stop' }[state];
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    if (source) {
      source.onended = null;
      source.stop();
      source = null;
    }
    state = 'idle';
    draw(-1);
  };
  const load = async (id) => {
    const answer = await fetch(`/sound/${id}.mp3`);
    if (!answer.ok) throw new Error(answer.status);
    return context.decodeAudioData(await answer.arrayBuffer());
  };
  const start = async () => {
    const id = place;
    state = 'loading';
    where.textContent = line();
    draw(-1);
    try {
      // so that an iPhone on silent still plays it
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      context ??= new AudioContext();
      const awake = context.resume(); // has to be asked for during the click itself
      clips[id] ??= load(id).catch((e) => {
        delete clips[id];
        throw e;
      });
      const clip = await clips[id];
      await awake;
      if (state !== 'loading' || place !== id) return; // stopped or changed while loading
      source = context.createBufferSource();
      source.buffer = clip;
      source.connect(context.destination);
      source.onended = stop;
      source.start();
      state = 'playing';
      const from = context.currentTime;
      const tick = () => {
        draw(Math.min(71, Math.floor(((context.currentTime - from) / clip.duration) * 72)));
        frame = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      if (place !== id) return;
      stop();
      where.textContent = 'The sound did not load. Please try again.';
    }
  };
  root.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-place]');
    if (chip) {
      const go = state !== 'idle';
      stop();
      place = chip.dataset.place;
      root.querySelectorAll('[data-place]').forEach((c) => c.setAttribute('aria-pressed', c === chip));
      where.textContent = line();
      if (go) start();
      else draw(-1);
    } else if (e.target === play) state === 'idle' ? start() : stop();
  });
  addEventListener('panel-closed', stop);
  draw(-1);
}

const ECHO = [74, 79, 71, 77, 82, 75, 70, 78, 76, 81, 73, 77, 80, 72, 78, 75, 79, 41, 36, 43, 38, 34, 40, 37, 42, 35, 39, 36];
const GONE = 18; // the first pass after the demolition
export function radar(root) {
  const input = $('#pass', root);
  const x = (i) => 28 + (i * 584) / 27;
  const y = (v) => 180 - v * 1.9;
  const set = (name, d) => $(`[data-${name}]`, root).setAttribute('d', d || 'M0 0');
  const dots = (keep) => ECHO.map((v, i) => (keep(i + 1) ? dot(x(i), y(v)) : '')).join('');
  const draw = () => {
    const now = +input.value;
    const says =
      now < GONE
        ? 'The houses are standing, and the echo is strong.'
        : now < GONE + 3
          ? 'The houses are gone, and the echo has dropped.'
          : 'The echo stays low. The tool looks for a lasting drop like this one.';
    set('bar', `M${f1(x(now - 1))} 18V152`);
    set('line', ECHO.map((v, i) => (i ? 'L' : 'M') + f1(x(i)) + ' ' + f1(y(v))).join(''));
    set(
      'later',
      dots((n) => n > now),
    );
    set(
      'dots',
      dots((n) => n <= now && n < GONE),
    );
    set(
      'gone',
      dots((n) => n <= now && n >= GONE),
    );
    $('.block', root).classList.toggle('cleared', now >= GONE);
    $('[data-says]', root).textContent = `Pass ${now} of 28. ${says}`;
    input.setAttribute('aria-valuetext', `${now} of 28. ${says}`);
  };
  input.addEventListener('input', draw);
  draw();
}

const townSvg = (t) =>
  `<svg viewBox="0 0 480 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-9 -9H490V350H-9z" fill="var(--ground)"/><g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${t.rv}" stroke="var(--road)" stroke-width="${t.rw}"/><path d="${t.riv}" stroke="var(--river)" stroke-width="46"/><path d="${t.rh}" stroke="var(--road)" stroke-width="${t.rw}"/></g><path d="${t.sh}" fill="#06101f" fill-opacity=".38"/><path d="${t.h1}" fill="var(--brick)"/><path d="${t.h2}" fill="var(--cream-roof)"/><path d="${t.h3}" fill="var(--orange-roof)"/><path d="${t.hd}" fill="#3a1408" fill-opacity=".2"/><path d="${t.ts}" fill="#06101f" fill-opacity=".3"/><path d="${t.tr}" fill="var(--tree)"/><path d="${t.th}" fill="var(--tree-light)"/></svg>`;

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
