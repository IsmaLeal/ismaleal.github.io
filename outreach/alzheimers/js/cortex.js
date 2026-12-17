/* The surface of the brain, drawn with WebGL on a canvas of its own that brain.js copies behind the
   regions. One renderer serves every brain of the page.
   data/cortex.bin: an average human cortex (fsaverage5; origin and licence in data/cortex-LICENSE.txt),
   already in the coordinates of data/regions.json. Layout, little endian: 2 x 10242 vertices
   (left hemisphere, then right) as 3 int16 in units of 1/300; then 20480 triangles as 3 uint16,
   the same for both hemispheres. */
const VERTICES = 10242;
const TRIANGLES = 20480;
const UNITS = 300;

const VERTEX_SHADER = `
attribute vec3 position;
attribute vec3 normal;
attribute float fold;
uniform mat3 turn;
uniform vec3 centre;
uniform vec2 scale;
uniform vec2 shift;
varying vec3 n;
varying float f;
void main() {
  vec3 p = turn * (position - centre);
  n = turn * normal;
  f = fold;
  gl_Position = vec4(p.xy * scale + shift, -p.z / 100.0, 1.0);
}`;

// light from above and from the side of the viewer; the grooves (fold < 0) darker, the rim brighter
const FRAGMENT_SHADER = `
precision mediump float;
varying vec3 n;
varying float f;
void main() {
  vec3 m = normalize(n);
  float facing = clamp(m.z, 0.0, 1.0);
  float light = 0.3 + 0.7 * clamp(dot(m, normalize(vec3(-0.35, 0.6, 0.75))), 0.0, 1.0);
  float groove = smoothstep(-0.7, 0.45, f);
  vec3 colour = mix(vec3(0.36, 0.23, 0.29), vec3(0.93, 0.74, 0.71), groove) * light;
  float alpha = mix(0.8, 0.52, facing);
  gl_FragColor = vec4(colour * alpha, alpha);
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

export class Cortex {
  /* buffer: the bytes of data/cortex.bin. `ready` stays false where there is no WebGL. */
  constructor(buffer) {
    const raw = new Int16Array(buffer, 0, 2 * VERTICES * 3);
    const half = new Uint16Array(buffer, raw.byteLength, TRIANGLES * 3);
    this.position = Float32Array.from(raw, (v) => v / UNITS);
    this.index = new Uint16Array(half.length * 2);
    this.index.set(half);
    this.index.set(half.map((i) => i + VERTICES), half.length);
    Object.assign(this, shape(this.position, this.index));
    this.canvas = document.createElement("canvas");
    this.gl = this.canvas.getContext("webgl", { alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.ready = false;
    if (!this.gl) return;
    this.canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); this.ready = false; });
    this.canvas.addEventListener("webglcontextrestored", () => this.setUp());
    this.setUp();
  }

  setUp() {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, FRAGMENT_SHADER]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    for (const [name, size] of [["position", 3], ["normal", 3], ["fold", 1]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, this[name], gl.STATIC_DRAW);
      const where = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(where);
      gl.vertexAttribPointer(where, size, gl.FLOAT, false, 0, 0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.index, gl.STATIC_DRAW);
    this.at = {};
    for (const name of ["turn", "centre", "scale", "shift"]) this.at[name] = gl.getUniformLocation(program, name);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    this.view = "";         // the view now on the canvas
    this.ready = true;
  }

  /* Draw the surface, unless the canvas already shows this view, and return the canvas.
     width, height, shiftX, shiftY: CSS pixels; scale: CSS pixels per unit of the data;
     turn: the rows of the rotation (screen right, screen up, towards the viewer). */
  draw({ width, height, dpr, turn, centre, scale, shiftX, shiftY }) {
    const { gl, canvas, at } = this;
    const view = [width, height, dpr, scale, shiftX, shiftY, ...turn.flat()].join();
    if (view === this.view) return canvas;
    this.view = view;
    const fine = Math.min(2, dpr);   // above 2 the eye sees no difference, and a phone pays for it
    const w = Math.round(width * fine);
    const h = Math.round(height * fine);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const [r, u, d] = turn;
    gl.uniformMatrix3fv(at.turn, false, [r[0], u[0], d[0], r[1], u[1], d[1], r[2], u[2], d[2]]);
    gl.uniform3fv(at.centre, centre);
    gl.uniform2f(at.scale, (2 * scale) / width, (2 * scale) / height);
    gl.uniform2f(at.shift, (2 * shiftX) / width, (-2 * shiftY) / height);
    gl.drawElements(gl.TRIANGLES, this.index.length, gl.UNSIGNED_SHORT, 0);
    return canvas;
  }
}
