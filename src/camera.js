// The camera stands where the photographer stood, so the tree and the photo line up.
export const PHOTO = { width: 387, height: 516, middle: 193.5, horizon: 368 };
export const EYE = [0, 1.5, 17];
export const WIDTH = 0.33; // how wide the view is
const UNIT = PHOTO.middle / WIDTH;

// A spot on the photo, and how far forward it is, to a point in the 3D world.
export function toWorld(x, y, z = 0) {
  const far = (EYE[2] - z) / UNIT;
  return [(x - PHOTO.middle) * far, EYE[1] + (PHOTO.horizon - y) * far, z];
}

// And back again.
export function toPhoto([x, y, z]) {
  const near = UNIT / (EYE[2] - z);
  return { x: PHOTO.middle + x * near, y: PHOTO.horizon - (y - EYE[1]) * near, scale: near };
}
