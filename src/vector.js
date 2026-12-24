// The little bits of 3D maths everything else uses. A point is [x, y, z].
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a, n) => [a[0] * n, a[1] * n, a[2] * n];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const size = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => times(a, 1 / (size(a) || 1));
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));

// Spin a direction around an axis.
export function spin(v, axis, degrees) {
  const a = (degrees * Math.PI) / 180;
  const c = Math.cos(a);
  return add(add(times(v, c), times(cross(axis, v), Math.sin(a))), times(axis, dot(axis, v) * (1 - c)));
}

// Random numbers that come out the same every time, so the tree does too.
export function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
