// Grow a tree that only goes where the tree in the photo goes.
// Fill its outline with dots. Every branch grows towards the dots near it, and
// reaching a dot uses it up. When dots pull a branch two ways, it splits.
// This is "space colonization" (Runions, Lane and Prusinkiewicz, 2007).
import { PHOTO, toWorld } from './camera.js';
import { hasTree } from './outline.js';
import { add, cross, dice, minus, mix, size, times, unit } from './vector.js';

const STEP = 0.14;
const REACHED = 0.3;
const SEES = 3.4;
const TWIG = 0.006;

// The trunk and the biggest branches, marked by hand on the photo: [x, y, how far forward].
const LIMBS = [
  [[207, 421, 0], [208, 395, 0], [208, 350, 0], [207, 322, 0]],
  [[207, 322, 0], [197, 308, 0.1], [191, 285, 0.2], [186, 262, 0.3], [174, 218, 0.5], [177, 185, 0.5], [181, 150, 0.4], [186, 112, 0.2]],
  [[207, 322, 0], [218, 304, -0.1], [222, 272, -0.2], [224, 245, -0.3], [231, 212, -0.4], [236, 175, -0.5], [241, 135, -0.4]],
  [[207, 322, 0], [182, 313, 0.4], [150, 309, 0.9], [118, 307, 1.3], [85, 300, 1.6]],
  [[191, 285, 0.2], [165, 255, 0.6], [140, 245, 0.9], [113, 233, 1.2], [82, 218, 1.3]],
  [[222, 272, -0.2], [238, 262, 0.2], [250, 244, 0.5], [263, 222, 0.7], [270, 195, 0.8], [285, 162, 0.8]],
  [[208, 326, 0], [240, 326, 0.4], [270, 328, 0.8], [312, 328, 1.2]],
  [[238, 262, 0.2], [270, 256, 0.6], [306, 246, 0.9]],
  [[182, 313, 0.4], [168, 336, 0.6], [140, 350, 0.8]],
  [[174, 218, 0.5], [150, 190, 0.9], [125, 160, 1.1]],
  [[197, 308, 0.1], [170, 285, -1.2], [130, 265, -2.3]],
  [[218, 304, -0.1], [250, 290, -1.3], [300, 280, -2.4]],
  [[191, 285, 0.2], [200, 255, 1.4], [205, 215, 2.6]],
  [[222, 272, -0.2], [215, 240, -1.6], [200, 200, -2.8]],
];

function fillWithDots(outline, count) {
  const roll = dice(11);
  const dots = [];
  while (dots.length < count) {
    const x = roll() * PHOTO.width;
    const y = roll() * 372;
    if (!outline(x, y)) continue;
    // A photo is flat, so the depth is a guess: about as deep as it is wide.
    const round = 1 - ((x - PHOTO.middle) / 205) ** 2 - ((y - 225) / 190) ** 2;
    const deep = 4.7 * Math.sqrt(Math.max(0.03, round));
    const z = roll() * 2 - 1;
    dots.push({ at: toWorld(x, y, Math.sign(z) * Math.abs(z) ** 0.8 * deep), nearest: 0, away: Infinity });
  }
  return dots;
}

function drawLimbs(tree) {
  const roll = dice(7);
  for (const [first, ...rest] of LIMBS) {
    const start = tree.length ? tree.reduce((best, b, i) => (size(minus(b.at, toWorld(...first))) < size(minus(tree[best].at, toWorld(...first))) ? i : best), 0) : -1;
    let from = start;
    if (start < 0) from = tree.push({ at: toWorld(...first), from: -1, splits: 0 }) - 1;
    for (const spot of rest) {
      const a = tree[from].at;
      const b = toWorld(...spot);
      const steps = Math.max(1, Math.round(size(minus(b, a)) / STEP));
      const wobble = times(unit(cross(minus(b, a), [0.2, 0.3, 1])), 0.05 * (roll() - 0.5) * 2);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        tree[from].splits++;
        const at = add(add(a, times(minus(b, a), t)), times(wobble, Math.sin(Math.PI * t)));
        from = tree.push({ at, from, splits: 0 }) - 1;
      }
    }
  }
}

function growTowards(tree, dots) {
  const roll = dice(5);
  let seen = 0;
  while (dots.length && seen < tree.length) {
    const fresh = Float32Array.from(tree.slice(seen).flatMap((b) => b.at));
    const calls = new Map();
    dots = dots.filter((dot) => {
      findNearest(dot, fresh, seen);
      if (dot.away < REACHED) return false; // reached, so it's used up
      // Each dot calls to the branch nearest to it.
      const way = unit(minus(dot.at, tree[dot.nearest].at));
      if (dot.away < SEES) calls.set(dot.nearest, add(calls.get(dot.nearest) ?? [0, 0, 0], way));
      return true;
    });
    seen = tree.length;

    // Every branch that was called grows one step that way.
    for (const [from, call] of calls) {
      const branch = tree[from];
      if (branch.splits > 3) continue;
      const ahead = branch.from < 0 ? [0, 1, 0] : unit(minus(branch.at, tree[branch.from].at));
      const out = unit(minus(branch.at, [0.4, 2.2, 0]));
      const shake = [roll() - 0.5, roll() - 0.5, roll() - 0.5];
      const way = unit(add(add(unit(call), times(ahead, 0.6)), add(times(out, 0.4), times(shake, 0.5))));
      branch.splits++;
      tree.push({ at: add(branch.at, times(way, STEP)), from, splits: 0 });
    }
  }
}

function findNearest(dot, fresh, first) {
  const [x, y, z] = dot.at;
  let best = dot.away * dot.away;
  let which = -1;
  for (let i = 0; i < fresh.length; i += 3) {
    const a = fresh[i] - x;
    const b = fresh[i + 1] - y;
    const c = fresh[i + 2] - z;
    const away = a * a + b * b + c * c;
    if (away < best) [best, which] = [away, i / 3];
  }
  if (which < 0) return;
  dot.nearest = first + which;
  dot.away = Math.sqrt(best);
}

// A branch has to be thick enough to carry everything that grows out of it.
function thicken(tree) {
  const load = new Float64Array(tree.length);
  for (let i = tree.length - 1; i >= 0; i--) {
    const branch = tree[i];
    branch.thick = load[i] ? load[i] ** (1 / 1.95) : TWIG;
    if (branch.from >= 0) load[branch.from] += branch.thick ** 1.95;
  }
  for (const branch of tree) branch.thick *= 1 + 0.75 * Math.exp(-branch.at[1] * 5);
}

export function photoTree(count = 11000) {
  const tree = [];
  drawLimbs(tree);
  const dots = fillWithDots(hasTree, count);
  growTowards(tree, dots);
  thicken(tree);
  // When each bit appears: how far it is from the ground, along the branches.
  for (const b of tree) b.born = b.from < 0 ? 0 : tree[b.from].born + size(minus(b.at, tree[b.from].at));
  const last = tree.reduce((most, b) => Math.max(most, b.born), 0);
  for (const b of tree) b.born /= last;
  for (const d of dots) d.gone = mix(tree[d.nearest].born, 1, 0.02);
  return { tree, dots };
}
