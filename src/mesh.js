// Turn a list of branches into numbers for the graphics card. Every piece of
// branch is one tube, and all the tubes are drawn in one go.
import { cross, dot, minus, size, times, unit } from './vector.js';

export const NUMBERS = 22; // per tube

export function tubes(tree) {
  const kids = tree.filter((b) => b.from >= 0);
  const out = new Float32Array(kids.length * NUMBERS);
  const way = [];
  const side = [];
  let at = 0;
  tree.forEach((branch, i) => {
    if (branch.from < 0) return;
    const parent = tree[branch.from];
    const here = unit(minus(branch.at, parent.at));
    const before = side[branch.from] ?? unit(cross(here, [0.3, 0.1, 1]));
    const flat = minus(before, times(here, dot(before, here)));
    side[i] = size(flat) > 0.1 ? unit(flat) : unit(cross(here, [1, 0.2, 0.3]));
    way[i] = here;
    // Join on smoothly if this carries straight on. A side branch starts on its own.
    const carriesOn = way[branch.from] && dot(way[branch.from], here) > 0.7;
    out.set([
      ...parent.at, Math.min(parent.thick, branch.thick * 1.4),
      ...branch.at, branch.thick,
      ...(carriesOn ? before : side[i]), parent.born,
      ...side[i], branch.born,
      ...(carriesOn ? way[branch.from] : here),
      ...here,
    ], at);
    at += NUMBERS;
  });
  return out;
}

// Spots for the dots, and when each one gets used up.
export const spots = (dots) => new Float32Array(dots.flatMap((d) => [...d.at, d.gone]));
