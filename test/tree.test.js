import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toPhoto, toWorld } from '../src/camera.js';
import { NUMBERS, tubes } from '../src/mesh.js';
import { hasTree } from '../src/outline.js';
import { photoTree } from '../src/photo-tree.js';
import { ruleTree } from '../src/rule.js';
import { match, shadowOf } from '../src/score.js';
import { COPY, RULE } from '../src/snippets.js';

const near = (a, b, gap = 1e-6) => assert.ok(Math.abs(a - b) < gap, `${a} is not ${b}`);
const copied = photoTree();

test('each extra go doubles the branches', () => {
  assert.equal(ruleTree(1).length - 1, 1);
  assert.equal(ruleTree(2).length - 1, 3);
  assert.equal(ruleTree(11).length - 1, 2047);
});

test('the rule makes branches thinner every time they split', () => {
  const tree = ruleTree(6);
  for (const b of tree) if (b.from > 0) assert.ok(b.thick < tree[b.from].thick);
});

test('a spot on the photo survives the trip to 3D and back', () => {
  for (const [x, y, z] of [[10, 20, 0], [207, 421, 3], [380, 300, -4]]) {
    const back = toPhoto(toWorld(x, y, z));
    near(back.x, x);
    near(back.y, y);
  }
});

test('the outline has a trunk and leaves, and sky around them', () => {
  assert.ok(hasTree(207, 390));
  assert.ok(hasTree(250, 150));
  assert.ok(!hasTree(10, 10));
  assert.ok(!hasTree(100, 400));
  assert.ok(!hasTree(-5, 900));
});

test('the photo tree comes out the same every time', () => {
  assert.deepEqual(photoTree(800).tree, photoTree(800).tree);
});

test('every dot is used up by the time the tree has grown', () => {
  assert.ok(copied.dots.every((d) => d.gone <= 1));
  assert.ok(copied.dots.filter((d) => d.away < 0.3).length > copied.dots.length * 0.95);
});

test('nothing grows before the branch it grows from', () => {
  for (const b of copied.tree) if (b.from >= 0) assert.ok(b.born > copied.tree[b.from].born);
});

test('the score is 0 for nothing and 1 for a perfect copy', () => {
  assert.equal(match(new Float32Array(387 * 516)), 0);
  const perfect = Float32Array.from({ length: 387 * 516 }, (_, i) => (hasTree(i % 387, Math.floor(i / 387)) ? 1 : 0));
  assert.equal(match(perfect), 1);
});

test('copying the photo beats the plain rule, but it still does not match', () => {
  const rule = match(shadowOf(ruleTree()));
  const copy = match(shadowOf(copied.tree));
  assert.ok(copy > rule + 0.08, `${copy} against ${rule}`);
  assert.ok(copy < 0.5);
});

test('every number sent to the graphics card is a real number', () => {
  for (const tree of [copied.tree, ruleTree(8, 60)]) {
    const mesh = tubes(tree);
    assert.equal(mesh.length, (tree.length - 1) * NUMBERS);
    assert.ok(mesh.every(Number.isFinite));
  }
});

test('the code shown on the page is the code that runs', () => {
  const rule = readFileSync(new URL('../src/rule.js', import.meta.url), 'utf8');
  const copy = readFileSync(new URL('../src/photo-tree.js', import.meta.url), 'utf8');
  assert.ok(rule.includes(RULE));
  for (const line of COPY.split('\n')) assert.ok(copy.includes(line), line);
});
