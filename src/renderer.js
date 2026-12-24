import { spots, tubes } from './mesh.js';
import { DOT, DOT_VERTEX, SKY, SKY_VERTEX, TREE, TREE_VERTEX } from './shaders.js';

function build(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const why = gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join(' ').trim();
    throw new Error(why || gl.getProgramInfoLog(program) || 'the shader was refused');
  }
  const at = {};
  return {
    use: () => gl.useProgram(program),
    set(values) {
      for (const [name, v] of Object.entries(values)) {
        const place = (at[name] ??= gl.getUniformLocation(program, name));
        if (typeof v === 'boolean') gl.uniform1i(place, v);
        else if (typeof v === 'number') gl.uniform1f(place, v);
        else gl[`uniform${v.length}f`](place, ...v);
      }
    },
  };
}

function store(gl, sizes, each) {
  const buffer = gl.createBuffer();
  const layout = gl.createVertexArray();
  const stride = sizes.reduce((a, b) => a + b, 0) * 4;
  gl.bindVertexArray(layout);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  let offset = 0;
  sizes.forEach((n, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(i, each);
    offset += n * 4;
  });
  return {
    count: 0,
    layout,
    fill(numbers) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.DYNAMIC_DRAW);
      this.count = (numbers.length * 4) / stride;
    },
  };
}

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, stencil: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is off');
  const sky = build(gl, SKY_VERTEX, SKY);
  const wood = build(gl, TREE_VERTEX, TREE);
  const dotted = build(gl, DOT_VERTEX, DOT);
  const nothing = gl.createVertexArray();
  const pieces = store(gl, [4, 4, 4, 4, 3, 3], 1);
  const dots = store(gl, [4], 0);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  return {
    load(tree, list = []) {
      pieces.fill(tubes(tree));
      dots.fill(spots(list));
    },

    // `screen` and `frame` are in page pixels. `frame` is where the photo would sit.
    draw({ screen, frame, turn = 0, grown = 1, fatten = 0.5, filled = 0 }) {
      const shrink = canvas.height / screen[1];
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(nothing);
      sky.use();
      sky.set({ frame, screen, shrink });
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindVertexArray(pieces.layout);
      wood.use();
      const pixel = (0.33 * 17 * 387) / 193.5 / (frame[2] * shrink);
      wood.set({ frame, screen, turn, grown, fatten, pixel, shadow: true });
      // The stencil makes sure crossing shadows don't get darker.
      gl.enable(gl.BLEND);
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.stencilOp(gl.KEEP, gl.INCR, gl.INCR);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, pieces.count);
      gl.disable(gl.STENCIL_TEST);
      gl.disable(gl.BLEND);

      gl.enable(gl.DEPTH_TEST);
      wood.set({ shadow: false });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, pieces.count);

      if (filled > 0 && dots.count) {
        gl.enable(gl.BLEND);
        gl.bindVertexArray(dots.layout);
        dotted.use();
        dotted.set({ frame, screen, turn, grown, filled, big: (frame[2] * shrink) / 105 });
        gl.drawArrays(gl.POINTS, 0, dots.count);
      }
    },
  };
}

