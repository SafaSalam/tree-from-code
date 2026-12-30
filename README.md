# Tree from code

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)

![A bare tree on a hill in front of a low sun, drawn by code](images/preview.jpg)

I'm building a tree in code until it matches a photo of a real one. Every episode adds something new, and at the end the code scores how close it got.

**[Grow it yourself here](https://safasalam.github.io/tree-from-code/)**: change the numbers in the code, spin the tree, and compare it with the real one's outline.

This is part of my series on learning computer graphics from scratch, by philsafa.

| Episode | What's new | Match |
|---|---|---|
| 1 (day 4) | Trunk and branches | 33% |

## Episode 1: branches

1. **One rule.** Grow a bit, then split. Then do the same to both halves. That's the whole of `grow` in [`src/rule.js`](src/rule.js). Each extra go roughly doubles the tree, so 11 goes make 2,047 branches. A function that calls itself like this is called recursion.
2. **Dots.** The plain rule makes *a* tree, but not the one in the photo. So the code fills the photo's outline with 11,000 dots.
3. **Chasing the dots.** Every branch grows towards the dots near it, and reaching a dot uses it up. When dots pull a branch two ways, it splits. This is called space colonization, from [a 2007 paper](http://algorithmicbotany.org/papers/colonization.egwnp2007.html) by Adam Runions, Brendan Lane and Przemyslaw Prusinkiewicz.
4. **The score.** Lay the tree on top of the photo's outline. The score is the part they share, out of everything either one covers. The plain rule gets 21%.

**What's not automatic:** I traced the outline from the photo once, and marked the trunk and the biggest branches by hand. A photo is also flat, so how deep the tree goes is a guess. The code grows everything else.

## Next

Leaves.

## Run it

There is nothing to install. Start any web server in this folder:

```bash
python3 -m http.server
```

Then open http://localhost:8000. To run the tests, you need Node 22:

```bash
node --test
```

## Where things are

- `src/rule.js`: the tree made from one rule
- `src/photo-tree.js`: the tree that follows the photo
- `src/outline.js`: the outline of the real tree
- `src/score.js`: how well they match
- `src/mesh.js`, `src/shaders.js`, `src/renderer.js`: drawing
- `src/app.js`: the page

No 3D library. Built with help from AI. The fonts are [Bagel Fat One](https://github.com/JAMO-TYPEFACE/BagelFat), [Figtree](https://github.com/erikdkennedy/figtree) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), under the Open Font License (see `fonts/`).

## The series

Learning computer graphics from scratch, by philsafa.

| Day | Project |
| --- | --- |
| 1 | [Tiny graphics engine](https://github.com/SafaSalam/tiny-graphics-engine): a photo rebuilt from straight lines |
| 2 | [A cat behind a black hole](https://github.com/SafaSalam/black-hole): light bent live in the browser |
| 3 | [This cat is one flat photo](https://github.com/SafaSalam/cat-3d): a 3D engine in plain JavaScript |
| 3 | [Eau de chat](https://github.com/SafaSalam/eau-de-chat): why glass looks like glass |
| 4 | [Tree from code](https://github.com/SafaSalam/tree-from-code): a tree grown to match a photo |
