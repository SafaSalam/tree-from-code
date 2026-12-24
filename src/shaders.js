const HEAD = `#version 300 es
precision highp float;
`;

// Shared by everything that stands in the scene.
const PLACE = `
uniform vec4 frame;   // where the photo's frame sits on the screen, in pixels
uniform vec2 screen;
uniform float turn;
const vec3 EYE = vec3(0., 1.5, 17.);
vec3 turned(vec3 p) {  // spin around the trunk
  float c = cos(turn), s = sin(turn);
  p.x -= .39;
  return vec3(c * p.x + s * p.z + .39, p.y, c * p.z - s * p.x);
}
vec4 project(vec3 p) {
  float far = EYE.z - p.z;
  vec2 onPhoto = vec2(193.5, 368.) + vec2(p.x - EYE.x, EYE.y - p.y) / far * (193.5 / .33);
  vec2 pixel = frame.xy + onPhoto / vec2(387., 516.) * frame.zw;
  vec2 place = pixel / screen * 2. - 1.;
  return vec4(place.x * far, -place.y * far, (far - 14.) / 14. * far, far);
}`;

export const SKY_VERTEX = `${HEAD}
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 1., 1.); }`;

export const SKY = `${HEAD}
uniform vec4 frame;
uniform vec2 screen;
uniform float shrink;
out vec4 colour;
float noise(float x) {
  float i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(fract(sin(i * 127.1) * 43758.5), fract(sin((i + 1.) * 127.1) * 43758.5), f);
}
float bumps(float x) { return noise(x) * .6 + noise(x * 2.1 + 7.) * .3 + noise(x * 4.3 + 3.) * .1; }
void main() {
  vec2 pixel = vec2(gl_FragCoord.x, screen.y * shrink - gl_FragCoord.y) / shrink;
  vec2 p = (pixel - frame.xy) / frame.zw * vec2(387., 516.);  // the same spot on the photo
  float soft = 516. / frame.w;
  vec3 c = mix(vec3(.17, .66, .99), vec3(.80, .93, .97), smoothstep(-60., 330., p.y));
  float sun = length((p - vec2(182., 345.)) * vec2(1., 1.15));
  c = mix(c, vec3(1., .93, .70), exp(-sun / 95.) * .85);
  float wide = abs(p.x - 175.);
  float far = 389. - 40. * (1. - exp(-wide / 130.)) - 6. * bumps(p.x * .035 + 20.);
  c = mix(c, mix(vec3(.72, .72, .60), vec3(.96, .82, .52), exp(-wide / 80.)), smoothstep(-soft, soft, p.y - far));
  float wood = 396. - 9. * bumps(p.x * .06 + 60.) - 3. * abs(sin(p.x * .11 + 2. * noise(p.x * .05)));
  c = mix(c, mix(vec3(.80, .47, .17), vec3(.93, .64, .25), exp(-wide / 60.)), smoothstep(-soft, soft, p.y - wood));
  float hill = 414. + .00022 * (p.x - 215.) * (p.x - 215.);
  vec3 grass = mix(vec3(.88, .78, .22), vec3(.47, .56, .13), smoothstep(0., 105., p.y - hill));
  grass = mix(grass, vec3(.33, .43, .11), smoothstep(100., 330., p.y - hill));
  c = mix(c, grass, smoothstep(-soft, soft, p.y - hill));
  c += vec3(.35, .26, .10) * exp(-sun / 30.) * step(p.y, hill);
  colour = vec4(c, 1.);
}`;

export const TREE_VERTEX = `${HEAD}${PLACE}
layout(location = 0) in vec4 start;     // where it starts, how thick
layout(location = 1) in vec4 end;       // where it ends, how thick
layout(location = 2) in vec4 startSide; // which way is sideways, when it's born
layout(location = 3) in vec4 endSide;
layout(location = 4) in vec3 startWay;
layout(location = 5) in vec3 endWay;
uniform float grown;     // how much of the tree has grown so far
uniform float fatten;    // how long a branch takes to get thick
uniform bool shadow;
uniform float pixel;     // the size of one pixel, 17 units away
out vec3 normal;
out vec3 spot;
void main() {
  float corner = float(gl_VertexID / 2) / 8. * 6.2831853;
  float along = float(gl_VertexID & 1);
  float length = clamp((grown - startSide.w) / max(1e-5, endSide.w - startSide.w), 0., 1.);
  float t = along * length;
  vec3 side = normalize(mix(startSide.xyz, endSide.xyz, t));
  vec3 way = normalize(mix(startWay, endWay, t));
  normal = side * cos(corner) + cross(way, side) * sin(corner);
  float age = grown - mix(startSide.w, endSide.w, t);
  float thick = mix(start.w, end.w, t) * pow(clamp(age / fatten, 0., 1.), .6);
  if (length <= 0.) thick = 0.;
  else thick = max(thick, pixel * .42);
  spot = turned(mix(start.xyz, end.xyz, t) + normal * thick);
  normal = turned(normal + vec3(.39, 0., 0.)) - vec3(.39, 0., 0.);
  if (shadow) {
    // Slide every point along the sunlight until it lands on the ground.
    float down = max(spot.y, 0.);
    spot = vec3(spot.x + down * .04, .0, spot.z + down * 2.1);
  }
  gl_Position = project(spot);
}`;

export const TREE = `${HEAD}
in vec3 normal;
in vec3 spot;
uniform bool shadow;
out vec4 colour;
void main() {
  if (shadow) {
    if (spot.z > 12.) discard;
    colour = vec4(.13, .16, .05, .62 * (1. - smoothstep(2., 11., spot.z)));
    return;
  }
  vec3 n = normalize(normal);
  vec3 look = normalize(vec3(0., 1.5, 17.) - spot);
  float sky = .5 + .5 * n.y;
  float edge = pow(1. - max(0., dot(n, look)), 2.5);
  vec3 c = mix(vec3(.17, .095, .06), vec3(.40, .27, .20), sky * (.55 + .45 * smoothstep(-.6, .8, n.x)));
  c += vec3(.85, .45, .14) * edge * .55 * (1. - .6 * smoothstep(3., 9., spot.y));
  colour = vec4(c, 1.);
}`;

export const DOT_VERTEX = `${HEAD}${PLACE}
layout(location = 0) in vec4 dot_;
uniform float grown;
uniform float filled;
uniform float big;
out vec3 tint;
void main() {
  vec3 p = dot_.xyz;
  float dice = fract(sin(float(gl_VertexID) * 12.9898) * 43758.5453);
  float here = smoothstep(0., .12, filled * 1.25 - (1. - (p.y - 1.5) / 9.) - dice * .1);
  float left = 1. - smoothstep(0., .025, grown - dot_.w);
  gl_Position = project(turned(p));
  gl_PointSize = big * here * left * (.7 + .6 * dice) * 17. / gl_Position.w;
  if (here * left <= .01) gl_Position = vec4(2., 2., 2., 1.);
  tint = mix(vec3(.93, .36, .08), vec3(1., .70, .16), dice);
}`;

export const DOT = `${HEAD}
in vec3 tint;
out vec4 colour;
void main() {
  float r = length(gl_PointCoord - .5);
  float a = 1. - smoothstep(.40, .5, r);
  if (a <= 0.) discard;
  colour = vec4(tint, a);
}`;
