// A tree is one rule: grow a bit, then split. Then do the same to both halves.
import { add, cross, spin, times as scale, unit } from './vector.js';

export function grow(branch, times) {
  if (times === 0) return;
  branch.longer();
  const [left, right] = branch.split();
  grow(left, times - 1);
  grow(right, times - 1);
}

export class Branch {
  constructor(tree, angle, from = 0, way = [0, 1, 0], side = [0, 0, 1], length = 2.3, thick = 0.27) {
    Object.assign(this, { tree, angle, from, way, side, length, thick });
  }

  longer() {
    const { tree, from, way, length, thick } = this;
    const start = tree[from];
    tree.push({ at: add(start.at, scale(way, length)), from, thick, born: start.born + 1 });
    this.from = tree.length - 1;
  }

  // Lean one half each way, and turn a bit so the tree isn't flat.
  split() {
    const { tree, angle, from, way, side, length, thick } = this;
    return [1, -0.86].map((lean) => {
      const next = unit(spin(way, side, angle * lean));
      const turned = unit(cross(next, unit(cross(spin(side, way, 68), next))));
      return new Branch(tree, angle, from, next, turned, length * (lean === 1 ? 0.8 : 0.76), thick * 0.7);
    });
  }
}

export function ruleTree(times = 11, angle = 25) {
  const tree = [{ at: [0.39, 0, 0], from: -1, thick: 0.36, born: 0 }];
  grow(new Branch(tree, angle), times);
  return tree;
}
