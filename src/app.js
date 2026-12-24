import { hasTree } from './outline.js';
import { PHOTO_FILE } from './photo.js';
import { photoTree } from './photo-tree.js';
import { createRenderer } from './renderer.js';
import { ruleTree } from './rule.js';
import { match, shadowOf } from './score.js';
import { COPY, RULE } from './snippets.js';
import { clamp, smooth } from './vector.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const real = $('real');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const now = { mode: 'rule', turn: 0, spin: 0, grown: 0, compare: 0 };
const GROW_TIME = { rule: 3.2, copy: 6 };
let copied; // the tree that follows the photo, grown once
let score = 0;
let renderer;
let growing = null; // when it started growing, or null once it's done
let drag = null;
let quality = 1;
let gaps = [];
let previous = 0;
let before = '';
let still = 0;
let resets = 0;

const steps = () => Number($('times').value);

// Fit the photo's frame in the part of the screen the panel doesn't cover.
function layout() {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (w >= 896) {
    const size = Math.min(h / 516, (w - 480) / 387);
    return [480 + (w - 480 - 387 * size) / 2, (h - 516 * size) * 0.7, 387 * size, 516 * size];
  }
  const top = document.querySelector('header').offsetHeight * 0.75;
  const room = h - document.querySelector('.panel').offsetHeight - 10;
  // The tree fills the photo from y = 38 to y = 430.
  const size = Math.min((w * 0.99) / 387, Math.max(120, room - top) / 392);
  return [(w - 387 * size) / 2, room - 430 * size, 387 * size, 516 * size];
}

function show() {
  if (now.mode === 'rule') renderer.load(ruleTree(steps(), Number($('angle').value)));
  else renderer.load(copied.tree, copied.dots);
  before = '';
}

function describe() {
  const rule = now.mode === 'rule';
  $('rule').setAttribute('aria-pressed', rule);
  $('copy').setAttribute('aria-pressed', !rule);
  $('rule-controls').hidden = !rule;
  $('copy-controls').hidden = rule;
  if (rule) {
    $('code').innerHTML = `grow(trunk, <b>${steps()}</b>); <b>// ${$('angle').value} degrees</b>\n\n${RULE}`;
  } else $('code').textContent = COPY;
  if (rule) {
    const many = 2 ** steps() - 1;
    $('score').textContent = many === 1 ? 'One branch. Technically a stick.' : `${many.toLocaleString('en')} branches from one rule.`;
  } else if (growing !== null) $('score').textContent = 'Every branch grows towards the dots near it.';
  else $('score').textContent = `Matches the photo: ${Math.round(score * 100)}%. It's bald.`;
}

function regrow() {
  growing = calm.matches ? null : performance.now();
  now.grown = growing === null ? 1 : 0;
  $('grown').value = now.grown * 100;
  describe();
}

function choose(mode) {
  now.mode = mode;
  now.compare = 0;
  $('compare').value = 0;
  if (mode === 'copy' && !copied) {
    copied = photoTree();
    score = match(shadowOf(copied.tree));
  }
  show();
  regrow();
}

function paint(rect, detail) {
  const { clientWidth: w, clientHeight: h } = canvas;
  const scale = Math.min(Math.min(devicePixelRatio || 1, 2) * detail, Math.sqrt(5e6 / (w * h)));
  const size = [Math.round(w * scale), Math.round(h * scale)];
  if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size;
  const rule = now.mode === 'rule';
  const pop = growing === null ? 1 : (performance.now() - growing) / 1000;
  renderer.draw({
    screen: [w, h],
    frame: rect,
    turn: now.turn,
    grown: now.grown * (rule ? steps() : 1) * 1.001,
    fatten: rule ? 1.6 : 0.4,
    filled: rule || now.grown >= 1 ? 0 : clamp(pop / 1.3),
  });
}

// The photo, or its outline, wiped across the tree.
function wipe([x, y, w, h]) {
  real.hidden = now.compare <= 0;
  Object.assign(real.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, clipPath: `inset(0 ${100 - now.compare * 100}% 0 0)` });
}

async function preparePhoto() {
  const paper = real.getContext('2d');
  [real.width, real.height] = [387, 516];
  if (PHOTO_FILE) {
    const picture = new Image();
    picture.src = PHOTO_FILE;
    await picture.decode();
    [real.width, real.height] = [picture.naturalWidth, picture.naturalHeight];
    paper.drawImage(picture, 0, 0);
    return;
  }
  paper.fillStyle = '#ea7a1c';
  for (let v = 0; v < 516; v += 3) for (let u = 0; u < 387; u += 3) if (hasTree(u, v)) paper.fillRect(u, v, 3, 3);
}

function frame(at) {
  requestAnimationFrame(frame);
  if (!renderer) return;
  const gap = at - previous;
  previous = at;
  if (!drag) {
    now.turn += now.spin * Math.min(0.05, gap / 1000);
    now.spin = Math.abs(now.spin) < 0.02 ? 0 : now.spin * Math.exp(-2.6 * Math.min(0.05, gap / 1000));
  }
  // To compare, it has to stand the way it does in the photo.
  if (now.compare > 0) {
    now.spin = 0;
    now.turn = Math.atan2(Math.sin(now.turn), Math.cos(now.turn)) * (calm.matches ? 0 : 0.8);
    if (Math.abs(now.turn) < 0.002) now.turn = 0;
  }
  if (growing !== null) {
    const wait = now.mode === 'copy' ? 1.5 : 0.2;
    const t = clamp(((at - growing) / 1000 - wait) / GROW_TIME[now.mode]);
    now.grown = now.mode === 'copy' ? t : smooth(t);
    $('grown').value = now.grown * 100;
    if (t >= 1) {
      growing = null;
      describe();
    }
  }
  const rect = layout();
  const key = JSON.stringify([rect, now, growing === null, canvas.clientWidth, canvas.clientHeight, devicePixelRatio]);
  if (key === before && growing === null) {
    // Nothing is moving, so there's time for one sharp picture. Then stop.
    gaps = [];
    if (++still === 8 && quality < 1) paint(rect, 1);
    return;
  }
  before = key;
  if (still < 8) keepUp(gap);
  still = 0;
  paint(rect, quality);
  wipe(rect);
}

// Draw fewer pixels if this device is slow.
function keepUp(gap) {
  gaps.push(gap);
  if (gaps.length < 20) return;
  const typical = gaps.sort((a, b) => a - b)[10];
  gaps = [];
  if (typical > 28) quality = Math.max(0.4, quality * 0.8);
}

function listen() {
  $('rule').addEventListener('click', () => choose('rule'));
  $('copy').addEventListener('click', () => choose('copy'));
  for (const id of ['times', 'angle']) {
    $(id).addEventListener('input', () => {
      growing = null;
      now.grown = 1;
      show();
      describe();
    });
  }
  $('grown').addEventListener('input', () => {
    growing = null;
    now.grown = $('grown').value / 100;
    describe();
  });
  $('compare').addEventListener('input', () => {
    if (growing !== null) {
      growing = null;
      now.grown = 1;
      $('grown').value = 100;
      describe();
    }
    now.compare = $('compare').value / 100;
  });
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, time: performance.now() };
    now.spin = 0;
  });
  addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const at = performance.now();
    const by = (event.clientX - drag.x) * 0.008;
    now.turn += by;
    now.spin = now.spin * 0.6 + (by / Math.max(0.008, (at - drag.time) / 1000)) * 0.4;
    Object.assign(drag, { x: event.clientX, time: at });
  });
  const drop = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (performance.now() - drag.time > 90 || calm.matches) now.spin = 0;
    now.spin = clamp(now.spin, -8, 8);
    drag = null;
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  canvas.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    now.turn += event.key === 'ArrowLeft' ? -0.2 : 0.2;
  });
  // If the graphics card resets, start again with less work. Give up after three goes.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    renderer = null;
    quality = Math.max(0.4, quality * 0.7);
    if (++resets > 2) fail(new Error('the graphics card kept stopping'));
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (resets > 2) return;
    try {
      renderer = createRenderer(canvas);
      show();
    } catch (error) {
      fail(error);
    }
  });
}

function fail(error) {
  console.error(error);
  document.body.classList.add('failed');
  $('score').textContent = error.message === 'WebGL2 is off'
    ? "This is just a picture of the tree, because your browser isn't using the graphics card. Turn on graphics acceleration (or hardware acceleration) in the browser's settings and restart it."
    : `This is just a picture of the tree, because it didn't load. Try another browser. The reason: ${error.message}`;
}

try {
  renderer = createRenderer(canvas);
  listen();
  preparePhoto().catch(console.error);
  choose('rule');
  previous = performance.now();
  requestAnimationFrame(frame);
} catch (error) {
  fail(error);
}
