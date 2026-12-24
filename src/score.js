// How much does the tree look like the one in the photo? Lay one on top of the
// other. The score is the part they share, out of everything either one covers.
import { PHOTO, toPhoto } from './camera.js';
import { hasTree } from './outline.js';

const { width, height } = PHOTO;
const GROUND = 422; // the trunk goes into the grass here

export function shadowOf(tree) {
  const cover = new Float32Array(width * height);
  for (const branch of tree) {
    if (branch.from < 0) continue;
    const a = toPhoto(tree[branch.from].at);
    const b = toPhoto(branch.at);
    const thick = branch.thick * a.scale; // half as wide as the branch, in pixels
    const ink = Math.min(1, thick * 2); // a twig thinner than a pixel only covers part of it
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2) + 1;
    const reach = Math.max(0, Math.round(thick - 0.5));
    for (let i = 0; i <= steps; i++) {
      const x = Math.floor(a.x + ((b.x - a.x) * i) / steps);
      const y = Math.floor(a.y + ((b.y - a.y) * i) / steps);
      for (let v = y - reach; v <= y + reach; v++) {
        for (let u = x - reach; u <= x + reach; u++) {
          if (u < 0 || v < 0 || u >= width || v >= GROUND || Math.hypot(u - x, v - y) > thick + 0.5) continue;
          cover[v * width + u] = Math.max(cover[v * width + u], ink);
        }
      }
    }
  }
  return cover;
}

export function match(cover, outline = hasTree) {
  let shared = 0;
  let all = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const mine = cover[y * width + x];
      const real = outline(x, y) ? 1 : 0;
      shared += Math.min(mine, real);
      all += Math.max(mine, real);
    }
  }
  return all ? shared / all : 0;
}
