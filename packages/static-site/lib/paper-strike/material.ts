export const atlasRows = 4;
export const atlasColumns = 8;

// Positions and material lengths are in CSS pixels, independent of display density.
export const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0, 1);
}`;

export const fragment = `#version 300 es
precision highp float;
uniform sampler2D paper, face;
uniform vec2 viewport, gridSize;
uniform vec2 strikes[${atlasRows * atlasColumns}];
uniform float scale, size;
vec2 tile;
float seed;
out vec4 color;

float tooth(vec2 p) {
  return texture(paper, p / 512.0).a;
}
float contact(vec2 p) {
  return texture(face, (tile + clamp(p / size + 0.5, 0.001, 0.999)) / vec2(${atlasColumns}, ${atlasRows})).a;
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float bead(vec2 p, vec2 radii) {
  return 1.0 - smoothstep(0.72, 1.15, length(p / radii));
}
float splashes(vec2 local) {
  // A few wet edge sites throw a comma of ink and smaller trailing beads.
  float angle = seed * 0.017;
  mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  vec2 q = turn * local + seed;
  vec2 cell = floor(q / 28.0);
  vec2 origin = (cell + vec2(0.28, 0.5)) * 28.0;
  vec2 d = q - origin;
  float r = hash(cell);
  vec2 foot = transpose(turn) * (origin - seed);
  float launch = contact(foot - transpose(turn) * vec2(4.0, 0.0));
  float lengthScale = 0.65 + 0.65 * r;
  d.x /= lengthScale;
  d.y += 0.15 * d.x * (r - 0.5);
  float drops = bead(d, vec2(3.4, 1.6));
  drops = max(drops, bead(d - vec2(6.2, 1.5), vec2(1.6, 1.2)));
  drops = max(drops, bead(d - vec2(10.8, -1.2), vec2(0.85)));
  return drops * launch * step(0.76, r);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, viewport.y - gl_FragCoord.y) / scale;
  vec2 pitch = vec2(size * 0.62, size);
  vec2 grid = (p - viewport / (2.0 * scale)) / pitch + gridSize * 0.5;
  vec2 cell = floor(grid);
  vec2 local = (fract(grid) - 0.5) * pitch;
  float fiber = tooth(p);
  vec3 sheet = vec3(0.953, 0.918, 0.831) * (1.0 - fiber);
  vec2 light = vec2(0.8, -0.6);
  float slope = tooth(p + light) - tooth(p - light);
  if (any(lessThan(cell, vec2(0))) || any(greaterThanEqual(cell, gridSize))) {
    color = vec4(sheet * (1.0 + slope), 1);
    return;
  }
  int index = int(cell.y * gridSize.x + cell.x);
  tile = vec2(index % ${atlasColumns}, index / ${atlasColumns});
  seed = strikes[index].x;
  float age = strikes[index].y;
  if (age < 0.0) {
    color = vec4(sheet * (1.0 + slope), 1);
    return;
  }

  // Impact packs the grain down inside each stroke. No bevel around its silhouette.
  float load = smoothstep(0.0, 0.035, age);
  float center = contact(local) * 0.25 * (contact(local + vec2(3,0)) +
    contact(local - vec2(3,0)) + contact(local + vec2(0,3)) + contact(local - vec2(0,3)));
  float pressure = center * load * exp(-5.0 * dot(local / size, local / size));
  vec2 pressed = p - (local / size) * 5.0 * pressure;
  fiber = tooth(pressed);
  sheet = vec3(0.953, 0.918, 0.831) * (1.0 - mix(fiber, 0.07, 0.32 * pressure));
  slope = (tooth(pressed + light) - tooth(pressed - light)) * (1.0 - 0.55 * pressure);

  // Ribbon transfer skips local hollows. Edge wicking follows the same stationary sheet.
  float hollow = fiber - 0.5 * (tooth(p + 3.0) + tooth(p - 3.0));
  float ribbon = tooth(p * 1.8 + vec2(seed, -seed));
  float wick = smoothstep(0.035, 0.48, age);
  vec2 edge = vec2(fiber - 0.07, ribbon - 0.07) * (10.0 + 34.0 * wick);
  float mask = contact(local + edge);
  vec2 weave = vec2(p.x + 0.38 * p.y, p.y) / vec2(8.5, 3.2) + mod(seed, 512.0);
  float wear = noise(weave) * 0.7 + noise(weave * 0.29) * 0.3 + 1.3 * hollow;
  float coverage = (1.0 - smoothstep(0.79, 0.88, wear)) *
    (1.0 - 0.27 * smoothstep(0.025, 0.095, hollow + ribbon * 0.14));
  float ink = mask * coverage;

  float drops = splashes(local) * (1.0 - contact(local));
  ink = max(ink, drops * smoothstep(0.02, 0.095, age));
  vec3 absorption = vec3(2.75, 2.26, 1.85);
  float wetEdge = max(drops, mask * (1.0 - contact(local + edge + light * 1.8)));
  float glint = wetEdge * ink * smoothstep(0.085, 0.135, ribbon) * (1.0 - 0.9 * wick);
  color = vec4(sheet * exp(-absorption * ink * load) * (1.0 + slope) + vec3(0.22 * glint * load), 1);
}`;
