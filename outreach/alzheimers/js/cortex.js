/* The surface of the brain and its fibres, drawn with WebGL on a canvas of its own that brain.js copies
   behind the regions. One renderer serves every brain of the page.
   data/cortex.bin: an average human cortex (fsaverage5; origin and licence in data/cortex-LICENSE.txt),
   already in the coordinates of data/regions.json. Layout, little endian: 2 x 10242 vertices
   (left hemisphere, then right) as 3 int16 in units of 1/300; then 20480 triangles as 3 uint16,
   the same for both hemispheres.
   The tint of the surface is a soft blend of the values of the nearest regions of the cortex: it goes
   with the points, it is not a map of where each region ends. */
import { FLOATS } from "./fibres.js";

const VERTICES = 10242;
const TRIANGLES = 20480;
const UNITS = 300;
const REGIONS = 83;
const NEAREST = 3;         // how many regions tint one point of the surface

// the colour of a concentration: a copy of concColour in colour.js
const COLOUR = `
vec3 concColour(float c) {
  vec3 cold = vec3(0.275, 0.439, 0.627);
  vec3 mid = vec3(0.804, 0.784, 0.478);
  vec3 hot = vec3(0.996, 0.675, 0.620);
  return c < 0.35 ? mix(cold, mid, c / 0.35) : mix(mid, hot, min(1.0, (c - 0.35) / 0.65));
}`;

const SURFACE_VERTEX = `
attribute vec3 position;
attribute vec3 normal;
attribute float fold;
attribute vec3 near;
attribute vec3 share;
uniform mat3 turn;
uniform vec3 centre;
uniform vec2 scale;
uniform vec2 shift;
uniform float values[${REGIONS}];
varying vec3 n;
varying float f;
varying float value;
varying float depth;
void main() {
  vec3 p = turn * (position - centre);
  n = turn * normal;
  f = fold;
  depth = p.z / 45.0;
  value = share.x * values[int(near.x + 0.5)] + share.y * values[int(near.y + 0.5)] + share.z * values[int(near.z + 0.5)];
  gl_Position = vec4(p.xy * scale + shift, -p.z / 100.0, 1.0);
}`;

// a warm light from above, a cold one from below, a bright rim; the grooves (fold < 0) are darker.
// Where there is protein the surface takes its colour, and shines a little by itself.
const SURFACE_FRAGMENT = `
precision mediump float;
varying vec3 n;
varying float f;
varying float value;
varying float depth;
uniform vec4 lens;   // rgb: the one colour of the values; w: 1 to use it, 0 for the scale of concentrations
${COLOUR}
void main() {
  vec3 m = normalize(n);
  float facing = clamp(m.z, 0.0, 1.0);
  float key = clamp(dot(m, normalize(vec3(-0.45, 0.7, 0.55))), 0.0, 1.0);
  float fill = clamp(dot(m, normalize(vec3(0.6, -0.5, 0.4))), 0.0, 1.0);
  float shine = pow(clamp(dot(m, normalize(vec3(-0.3, 0.5, 0.9))), 0.0, 1.0), 22.0);
  float rim = pow(1.0 - facing, 2.6);
  float groove = smoothstep(-0.75, 0.5, f);
  vec3 skin = mix(vec3(0.17, 0.15, 0.27), vec3(0.56, 0.45, 0.53), groove);
  vec3 light = vec3(0.24, 0.27, 0.36) + key * vec3(0.74, 0.65, 0.60) + fill * vec3(0.08, 0.13, 0.24);
  float much = smoothstep(0.02, 0.5, value);
  vec3 tint = lens.w > 0.5 ? lens.rgb : concColour(value);
  vec3 colour = mix(skin, tint * mix(0.45, 1.0, groove), 0.68 * much) * light;
  colour += tint * much * 0.10 * groove;
  colour += shine * groove * vec3(0.10, 0.085, 0.08);
  colour += rim * mix(vec3(0.40, 0.42, 0.58), tint, 0.6 * much) * 0.42;
  colour *= 0.82 + 0.18 * clamp(depth, -1.0, 1.0);
  float alpha = mix(0.95, 0.78, facing);
  gl_FragColor = vec4(colour * alpha, alpha);
}`;

// the same surface with a light of its own for each region, red, green and blue, that shines over the rest
const LIT_VERTEX = SURFACE_VERTEX
  .replace("uniform float values[", "uniform vec4 glows[")
  .replace("varying float value;", "varying vec3 glow;")
  .replace("value = ", "glow = ")
  .replace(/values\[(.*?)\]/g, "glows[$1].rgb");
const LIT_FRAGMENT = SURFACE_FRAGMENT
  .replace("varying float value;", "varying vec3 glow;")
  .replace("void main() {", "void main() {\n  float value = 0.0;")
  .replace("colour *= 0.82", "colour += (1.0 - exp(-1.5 * glow)) * (mix(0.25, 1.0, groove) * (0.3 + 0.6 * key + 0.25 * facing) + 0.7 * rim);\n  colour *= 0.82");

// a ribbon along a curve with three points, as wide as the connection is strong
const FIBRE_VERTEX = `
attribute vec3 a;
attribute vec3 bend;
attribute vec3 b;
attribute vec2 where;    // how far along the curve, 0 to 1; and which edge of the ribbon, -1 or 1
attribute vec3 link;     // strength, and the regions at both ends
uniform mat3 turn;
uniform vec3 centre;
uniform vec2 scale;
uniform vec2 shift;
uniform vec2 pixel;      // one CSS pixel, in clip units
uniform float values[${REGIONS}];
uniform float thick;
uniform mediump float focus;   // the fragment shader has it too, with this precision
varying float along;
varying float edge;
varying float strength;
varying float from;
varying float to;
varying float nearness;
varying float chosen;
void main() {
  float t = where.x;
  vec3 p = turn * (mix(mix(a, bend, t), mix(bend, b, t), t) - centre);
  vec2 way = (turn * (mix(bend, b, t) - mix(a, bend, t))).xy * scale / pixel;
  vec2 normal = normalize(vec2(-way.y, way.x) + vec2(0.0001, 0.0));
  chosen = (abs(link.y - focus) < 0.5 || abs(link.z - focus) < 0.5) ? 1.0 : 0.0;
  nearness = 0.5 + 0.5 * clamp(p.z / 40.0, -1.0, 1.0);
  along = t;
  edge = where.y;
  strength = link.x;
  from = values[int(link.y + 0.5)];
  to = values[int(link.z + 0.5)];
  float width = (0.9 + 1.7 * strength) * thick * (0.7 + 0.5 * nearness);
  gl_Position = vec4(p.xy * scale + shift + normal * where.y * width * pixel, 0.0, 1.0);
}`;

// faint by itself; lit by the protein at its two ends; and where they differ, drops that travel from the
// end with more to the end with less, brighter the larger the difference
const FIBRE_FRAGMENT = `
precision mediump float;
varying float along;
varying float edge;
varying float strength;
varying float from;
varying float to;
varying float nearness;
varying float chosen;
uniform float focus;
uniform float phase;
uniform float plain;     // 1: no protein to show
uniform vec4 lens;
${COLOUR}
void main() {
  float soft = 1.0 - edge * edge;
  float core = soft * soft;
  float here = mix(from, to, along);
  float gap = abs(from - to);
  float way = from > to ? along : 1.0 - along;
  float wave = fract(way * 1.5 - phase + strength * 7.0);
  float drop = pow(wave, 9.0) * smoothstep(1.0, 0.96, wave);
  float much = smoothstep(0.0, 0.35, here);
  vec3 colour = lens.w > 0.5 ? lens.rgb : mix(concColour(here), vec3(1.0, 0.95, 0.86), drop * 0.12);
  vec3 faint = vec3(0.62, 0.70, 0.86);
  float rest = (0.05 + 0.26 * strength) * (0.6 + 0.4 * plain);
  float lit = (0.16 + 0.42 * strength) * much + (0.08 + 1.3 * drop) * smoothstep(0.0, 0.45, gap) * (0.4 + 0.6 * strength);
  if (lens.w > 0.5) lit = (0.25 + 1.6 * drop) * smoothstep(0.0, 0.4, gap) * (0.4 + 0.6 * strength);
  vec3 glow = faint * rest * (1.0 - 0.75 * much * (1.0 - plain)) + (1.0 - plain) * colour * lit;
  if (focus > -0.5) glow = chosen > 0.5 ? glow * 1.3 + vec3(0.98, 0.90, 0.50) * (0.30 + 0.75 * strength) : glow * 0.25;
  glow *= core * mix(0.35, 1.15, nearness);
  gl_FragColor = vec4(glow, max(glow.r, max(glow.g, glow.b)) * 0.6);
}`;

/* For each vertex: its outward normal, and its fold: how far it stands out of (+) or sinks below (-)
   the mean of its neighbours, along the normal, smoothed and scaled to about -1..1. */
function shape(position, index) {
  const count = position.length / 3;
  const normal = new Float32Array(position.length);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const u = [0, 1, 2].map((k) => position[b + k] - position[a + k]);
    const v = [0, 1, 2].map((k) => position[c + k] - position[a + k]);
    // the coordinates of the data are left-handed (x grows to the left), so v x u points outwards
    const w = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
    for (const i of [a, b, c]) for (let k = 0; k < 3; k += 1) normal[i + k] += w[k];
  }
  for (let i = 0; i < normal.length; i += 3) {
    const d = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1;
    for (let k = 0; k < 3; k += 1) normal[i + k] /= d;
  }
  // the mean of `values` (with `size` numbers per vertex) over the neighbours of each vertex
  const around = (values, size) => {
    const sum = new Float32Array(values.length);
    const times = new Float32Array(count);
    for (let t = 0; t < index.length; t += 3) {
      for (let e = 0; e < 3; e += 1) {
        const i = index[t + e];
        const j = index[t + ((e + 1) % 3)];
        for (let k = 0; k < size; k += 1) sum[i * size + k] += values[j * size + k];
        times[i] += 1;
      }
    }
    return sum.map((s, i) => s / (times[Math.floor(i / size)] || 1));
  };
  const mean = around(position, 3);
  let fold = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    for (let k = 0; k < 3; k += 1) fold[i] += (position[3 * i + k] - mean[3 * i + k]) * normal[3 * i + k];
  }
  for (let pass = 0; pass < 2; pass += 1) {
    const near = around(fold, 1);
    fold = fold.map((v, i) => (v + near[i]) / 2);
  }
  const spread = Math.sqrt(fold.reduce((s, v) => s + v * v, 0) / count) || 1;
  return { normal, fold: fold.map((v) => v / (2 * spread)) };
}

/* For each vertex, the regions of the cortex of its side that are nearest to it, and the share of each one
   in its tint. Regions below the cortex (thalamus, hippocampus, amygdala...) do not tint it. */
function tints(position, regions) {
  const near = new Float32Array(position.length);
  const share = new Float32Array(position.length);
  const deep = /Thalamus|Caudate|Putamen|Pallidum|Accumbens|Hippocampus|Amygdala|Brain-Stem/;
  const sides = ["left", "right"].map((hemi) => regions
    .map((r, i) => ({ i, pos: r.pos, hemi: r.hemi, name: r.name }))
    .filter((r) => r.hemi === hemi && !deep.test(r.name)));
  for (let v = 0; v < position.length / 3; v += 1) {
    const best = [];
    for (const { i, pos } of sides[v < VERTICES ? 0 : 1]) {
      const d = (pos[0] - position[3 * v]) ** 2 + (pos[1] - position[3 * v + 1]) ** 2 + (pos[2] - position[3 * v + 2]) ** 2;
      if (best.length < NEAREST || d < best[NEAREST - 1].d) {
        best.push({ i, d });
        best.sort((p, q) => p.d - q.d);
        best.length = Math.min(best.length, NEAREST);
      }
    }
    const weights = best.map(({ d }) => 1 / (d + 4) ** 2);
    const all = weights.reduce((s, w) => s + w, 0);
    best.forEach(({ i }, k) => { near[3 * v + k] = i; share[3 * v + k] = weights[k] / all; });
  }
  return { near, share };
}

export class Cortex {
  /* buffer: the bytes of data/cortex.bin; regions: data/regions.json; fibres: a Fibres (fibres.js).
     `ready` stays false where there is no WebGL. */
  constructor(buffer, regions, fibres) {
    this.ready = false;
    this.canvas = document.createElement("canvas");
    this.gl = this.canvas.getContext("webgl", { alpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!this.gl) return;
    const raw = new Int16Array(buffer, 0, 2 * VERTICES * 3);
    const half = new Uint16Array(buffer, raw.byteLength, TRIANGLES * 3);
    this.position = Float32Array.from(raw, (v) => v / UNITS);
    this.index = new Uint16Array(half.length * 2);
    this.index.set(half);
    this.index.set(half.map((i) => i + VERTICES), half.length);
    Object.assign(this, shape(this.position, this.index), tints(this.position, regions));
    this.ribbons = fibres.mesh();
    this.empty = new Float32Array(REGIONS);
    this.canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); this.ready = false; });
    this.canvas.addEventListener("webglcontextrestored", () => this.setUp());
    this.setUp();
  }

  /* Compile a program: { program, at: where its uniforms are, index: its index buffer,
     parts: its attributes as [name, size, buffer, stride, offset], the last two in bytes }. */
  program(vertex, fragment, uniforms) {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return null;
    }
    const at = {};
    for (const name of uniforms) at[name] = gl.getUniformLocation(program, name);
    return { program, at, parts: [], index: null };
  }

  store(target, data) {
    const { gl } = this;
    const buffer = gl.createBuffer();
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return buffer;
  }

  setUp() {
    const { gl } = this;
    const view = ["turn", "centre", "scale", "shift", "values", "lens"];
    this.surface = this.program(SURFACE_VERTEX, SURFACE_FRAGMENT, view);
    this.bundles = this.program(FIBRE_VERTEX, FIBRE_FRAGMENT, [...view, "pixel", "thick", "focus", "phase", "plain"]);
    this.lit = this.program(LIT_VERTEX, LIT_FRAGMENT, [...view, "glows"]);
    if (!this.surface || !this.bundles || !this.lit) return;
    for (const [name, size] of [["position", 3], ["normal", 3], ["fold", 1], ["near", 3], ["share", 3]]) {
      this.surface.parts.push([name, size, this.store(gl.ARRAY_BUFFER, this[name]), 0, 0]);
    }
    this.surface.index = this.store(gl.ELEMENT_ARRAY_BUFFER, this.index);
    Object.assign(this.lit, { parts: this.surface.parts, index: this.surface.index });
    const ribbon = this.store(gl.ARRAY_BUFFER, this.ribbons.vertices);
    let offset = 0;
    for (const [name, size] of [["a", 3], ["bend", 3], ["b", 3], ["where", 2], ["link", 3]]) {
      this.bundles.parts.push([name, size, ribbon, FLOATS * 4, offset]);
      offset += size * 4;
    }
    this.bundles.index = this.store(gl.ELEMENT_ARRAY_BUFFER, this.ribbons.index);
    gl.clearColor(0, 0, 0, 0);
    this.ready = true;
  }

  /* Make a program current, with its attributes and the uniforms that both programs share. */
  use({ program, at, parts, index }, view) {
    const { gl } = this;
    gl.useProgram(program);
    for (let k = 0; k < 5; k += 1) gl.disableVertexAttribArray(k);
    for (const [name, size, buffer, stride, offset] of parts) {
      const where = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(where);
      gl.vertexAttribPointer(where, size, gl.FLOAT, false, stride, offset);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    const [r, u, d] = view.turn;
    gl.uniformMatrix3fv(at.turn, false, [r[0], u[0], d[0], r[1], u[1], d[1], r[2], u[2], d[2]]);
    gl.uniform3fv(at.centre, view.centre);
    gl.uniform2f(at.scale, (2 * view.scale) / view.width, (2 * view.scale) / view.height);
    gl.uniform2f(at.shift, (2 * view.shiftX) / view.width, (-2 * view.shiftY) / view.height);
    const colour = view.lens ? view.lens.colour.map((v) => v / 255) : [0, 0, 0];
    gl.uniform4f(at.lens, ...colour, view.lens ? 1 : 0);
    return at;
  }

  /* Draw the surface and the fibres, and return the canvas.
     width, height, shiftX, shiftY: CSS pixels; scale: CSS pixels per unit of the data;
     turn: the rows of the rotation (screen right, screen up, towards the viewer);
     values: what tints each region, 0 to 1, or null; conc: the concentrations that light the fibres, or null;
     lens: { colour } to show the values in one colour, or null for the scale of concentrations;
     glows: instead of the values, the light of each region (four numbers each: red, green, blue, and one not used);
     focus: the region whose fibres stand out, or null; phase: how far the drops have travelled;
     fibres: false draws the surface alone. */
  draw(view) {
    const { gl, canvas, surface, bundles } = this;
    const { width, height, dpr } = view;
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let at = this.use(view.glows ? this.lit : surface, view);
    if (view.glows) gl.uniform4fv(at.glows, view.glows); else gl.uniform1fv(at.values, view.values || this.empty);
    gl.drawElements(gl.TRIANGLES, this.index.length, gl.UNSIGNED_SHORT, 0);
    if (view.fibres === false) return canvas;
    // the fibres add their light to the surface
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);   // like light on a screen: many fibres do not burn to white
    at = this.use(bundles, view);
    gl.uniform1fv(at.values, view.conc || this.empty);
    gl.uniform2f(at.pixel, 2 / width, 2 / height);
    gl.uniform1f(at.thick, Math.max(0.6, Math.min(1.5, view.scale / 8)));
    gl.uniform1f(at.focus, view.focus === null ? -1 : view.focus);
    gl.uniform1f(at.phase, view.phase % 1000);
    gl.uniform1f(at.plain, view.conc ? 0 : 1);
    gl.drawElements(gl.TRIANGLES, view.focus === null ? this.ribbons.mainIndex : this.ribbons.index.length, gl.UNSIGNED_SHORT, 0);
    return canvas;
  }
}
