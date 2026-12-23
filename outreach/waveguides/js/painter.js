/* Paints a field on the graphics card (WebGL 2): one canvas and one program for every figure of the page,
   because a browser gives a page only a few of them; view.js copies the result where it is needed.
   For every pixel of the screen, and not for every cell, the program works out the field between the cells
   (a smooth curve through the 16 cells around, Catmull and Rom, 1974), its colour, the edge of the glass, and
   a soft halo where there is energy. Without WebGL 2, painter() is null and view.js paints cell by cell. */

const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D field;     // Hz, one number per cell
uniform sampler2D glass;     // how much of each cell is core: 0 to 1
uniform sampler2D halo;      // the energy, blurred, on a coarser grid
uniform vec2 cells;          // the size of the grid
uniform vec4 frame;          // the grid's place in the picture: left, top, pixels per cell, height of the picture
uniform vec4 crop;           // the part of the grid shown: i0, j0, i1, j1
uniform float level;         // the field drawn at full colour
uniform float edges;         // 1: the edge of the glass is drawn; 0: not
uniform float feather;       // over how many pixels the picture fades into the page
out vec4 colour;

const vec3 BG = vec3(0.0, 33.0, 71.0) / 255.0;
const vec3 CORE = vec3(17.0, 60.0, 112.0) / 255.0;
const vec3 UP = vec3(222.0, 214.0, 120.0) / 255.0;
const vec3 DOWN = vec3(226.0, 164.0, 240.0) / 255.0;
const vec3 INK = vec3(244.0, 239.0, 230.0) / 255.0;

vec4 weights(float t) {
  float t2 = t * t, t3 = t2 * t;
  return 0.5 * vec4(-t + 2.0 * t2 - t3, 2.0 - 5.0 * t2 + 3.0 * t3, t + 4.0 * t2 - 3.0 * t3, t3 - t2);
}

float fieldAt(vec2 p) {
  vec2 q = p - 0.5;
  ivec2 base = ivec2(floor(q));
  vec2 f = q - vec2(base);
  vec4 wx = weights(f.x), wy = weights(f.y);
  ivec2 last = ivec2(cells) - 1;
  float sum = 0.0;
  for (int j = 0; j < 4; j += 1) {
    float row = 0.0;
    for (int i = 0; i < 4; i += 1) row += wx[i] * texelFetch(field, clamp(base + ivec2(i - 1, j - 1), ivec2(0), last), 0).r;
    sum += wy[j] * row;
  }
  return sum;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, frame.w - gl_FragCoord.y);
  vec2 p = (pixel - frame.xy) / frame.z;
  vec2 inside = min(p - crop.xy, crop.zw - p) * frame.z;
  float seen = min(inside.x, inside.y);
  if (seen <= 0.0) { colour = vec4(0.0); return; }
  float core = texture(glass, p / cells).r;
  float slope = max(fwidth(core), 1e-3);
  vec3 c = mix(BG, CORE, smoothstep(0.5 - slope, 0.5 + slope, core));
  float energy = texture(halo, p / cells).r;
  c += vec3(0.26, 0.27, 0.34) * energy * energy * (1.0 + 0.5 * core);
  float t = fieldAt(p) / level;
  float strength = 1.0 - exp(-1.9 * pow(abs(t), 0.85));
  vec3 tint = t > 0.0 ? UP : DOWN;
  c = mix(c, tint, strength);
  c += vec3(0.22, 0.2, 0.2) * smoothstep(0.55, 1.15, abs(t));
  if (edges > 0.5) {
    float line = 1.0 - smoothstep(0.35, 1.25, abs(core - 0.5) / slope);
    c = mix(c, INK, 0.5 * line);
  }
  // a grain finer than one step of colour, against bands in the dark
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  float alpha = smoothstep(0.0, max(feather, 0.01), seen);
  colour = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);
}`;

const BLOCK = 5;                          // cells per side of a block of the halo

let made;                                 // undefined: not tried yet

export function painter() {
  if (made === undefined) made = create();
  return made;
}

function create() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const at = {};
  for (const name of ["field", "glass", "halo", "cells", "frame", "crop", "level", "edges", "feather"]) at[name] = gl.getUniformLocation(program, name);
  const textures = ["field", "glass", "halo"].map((name, unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const filter = name === "field" ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(at[name], unit);
    return texture;
  });
  let shown = null;                       // the grid whose glass is in the texture, and which version of it
  let version = -1;
  let lost = false;
  canvas.addEventListener("webglcontextlost", () => { lost = true; });

  return {
    canvas,
    ok: () => !lost && textures.length === 3,
    /* Paints grid on the canvas, w × h pixels. place: { left, top, scale } in pixels. */
    paint(grid, w, h, place, crop, { level, plain, feather }) {
      const { nx, ny } = grid;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      if (shown !== grid || version !== grid.materials) {
        const core = new Uint8Array(nx * ny);
        for (let k = 0; k < core.length; k += 1) core[k] = Math.round(255 * Math.max(0, Math.min(1, (grid.eps[k] - 1.8) / 0.6)));
        gl.activeTexture(gl.TEXTURE1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, nx, ny, 0, gl.RED, gl.UNSIGNED_BYTE, core);
        shown = grid;
        version = grid.materials;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, nx, ny, 0, gl.RED, gl.FLOAT, grid.Hz);
      const soft = halo(grid, level);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, soft.across, soft.down, 0, gl.RED, gl.UNSIGNED_BYTE, soft.data);
      gl.uniform2f(at.cells, nx, ny);
      gl.uniform4f(at.frame, place.left, place.top, place.scale, h);
      gl.uniform4f(at.crop, crop.i0, crop.j0, crop.i1, crop.j1);
      gl.uniform1f(at.level, level);
      gl.uniform1f(at.edges, plain ? 0 : 1);
      gl.uniform1f(at.feather, feather);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
  };
}

/* The size of the field in blocks of cells, blurred twice, as bytes. */
let a = new Float32Array(0);
let b = new Float32Array(0);
let bytes = new Uint8Array(0);
function halo(grid, level) {
  const { nx, ny, Hz, box } = grid;
  const across = Math.ceil(nx / BLOCK);
  const down = Math.ceil(ny / BLOCK);
  const size = across * down;
  if (a.length !== size) { a = new Float32Array(size); b = new Float32Array(size); bytes = new Uint8Array(size); }
  a.fill(0);
  if (box) {
    for (let j = box.j0; j < box.j1; j += 1) {
      const row = Math.floor(j / BLOCK) * across;
      for (let i = box.i0; i < box.i1; i += 1) a[row + ((i / BLOCK) | 0)] += Math.abs(Hz[j * nx + i]);
    }
    for (let pass = 0; pass < 2; pass += 1) {
      for (let j = 0; j < down; j += 1) {
        for (let i = 0; i < across; i += 1) {
          const k = j * across + i;
          b[k] = 0.25 * (i ? a[k - 1] : 0) + 0.5 * a[k] + 0.25 * (i < across - 1 ? a[k + 1] : 0);
        }
      }
      for (let k = 0; k < size; k += 1) a[k] = 0.25 * (k >= across ? b[k - across] : 0) + 0.5 * b[k] + 0.25 * (k < size - across ? b[k + across] : 0);
    }
  }
  const scale = 255 / (BLOCK * BLOCK * level * 0.6);
  for (let k = 0; k < size; k += 1) bytes[k] = Math.min(255, a[k] * scale);
  return { across, down, data: bytes };
}
