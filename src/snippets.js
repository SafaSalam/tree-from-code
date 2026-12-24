// The code shown on the page. A test checks that these lines really are in the
// files that grow the trees.
export const RULE = `function grow(branch, times) {
  if (times === 0) return;
  branch.longer();
  const [left, right] = branch.split();
  grow(left, times - 1);
  grow(right, times - 1);
}`;

export const COPY = `const dots = dotsInside(hasTree, count, roll);
growTowards(tree, dots, roll);
if (dot.away < REACHED) return false;`;
