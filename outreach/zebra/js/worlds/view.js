/* The canvas of the stages that have a picture of their own: a sea shell, waves, a snow crystal, a spark, a slime mould.
   It lies where the skin lies (../skin.js) and shows while the skin rests.

   A model (shell.js, waves.js, flake.js, lightning.js, mould.js) is a grid with two numbers per cell:
     columns, rows    its size
     first, second    the numbers, as Float32Array, row by row
     hex              false: square cells · true: hexagons, cell (q, r) at x = q + r / 2, y = r √3 / 2
   A look is how those numbers become a colour:
     shader           the body of  vec4 colour(vec2 value, float edge, vec3 normal, vec3 toLamp, float glint)
                      in GLSL: value = the two numbers · edge = how steep the first one is ·
                      the colour it returns is premultiplied
     seen             the first number as it is seen, a formula of v in GLSL; v itself if it is missing
     relief           how far the first number stands up
     sharpness        how little a cell blends with its neighbours
     plain(a, b)      the same colour, roughly, as [r, g, b, alpha] from 0 to 1, for a browser
                      without WebGL2 */

const VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

/* Each pixel is the mean of the cells around it, the nearer the heavier (a bell curve); the slope of
   that mean gives the light. */
const fragment = (look) => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D grid;
uniform vec2 screen;        // pixels
uniform vec2 origin;        // where the corner of cell (0, 0) is, in pixels
uniform float cellSize;     // pixels
uniform bool hex;
uniform vec3 lamp;          // x, y and height, in pixels
uniform float relief;
uniform float sharpness;
out vec4 result;
const float ROW = 0.8660254;

float seen(float v) {
  return ${look.seen ?? 'v'};
}

${look.shader}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, screen.y - gl_FragCoord.y);
  vec2 place = (pixel - origin) / cellSize;
  ivec2 size = textureSize(grid, 0);
  ivec2 base = hex
    ? ivec2(round(vec2(place.x - 0.5 * round(place.y / ROW), place.y / ROW)))
    : ivec2(floor(place));
  vec2 sum = vec2(0.0);
  vec2 pull = vec2(0.0);        // the slope of the first number, not yet divided
  vec2 drift = vec2(0.0);       // the slope of the weights
  float total = 0.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    ivec2 cell = base + ivec2(i, j);
    vec2 at = hex ? vec2(float(cell.x) + 0.5 * float(cell.y), ROW * float(cell.y)) : vec2(cell) + 0.5;
    vec2 off = at - place;
    float weight = exp(-sharpness * dot(off, off));
    vec2 value = texelFetch(grid, clamp(cell, ivec2(0), size - 1), 0).rg;
    value.r = seen(value.r);
    sum += weight * value;
    total += weight;
    pull += weight * off * value.r;
    drift += weight * off;
  }
  vec2 value = sum / total;
  vec2 slope = 2.0 * sharpness * (pull - value.r * drift) / total;
  vec3 normal = normalize(vec3(-relief * slope, 1.0));
  vec3 toLamp = normalize(vec3(lamp.xy - pixel, lamp.z));
  float glint = max(dot(normal, normalize(toLamp + vec3(0.0, 0.0, 1.0))), 0.0);
  result = colour(value, length(slope), normal, toLamp, glint);
}`;

function compile(gl, look) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment(look)]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const places = {};
  for (const name of ['screen', 'origin', 'cellSize', 'hex', 'lamp', 'relief', 'sharpness']) {
    places[name] = gl.getUniformLocation(program, name);
  }
  return { program, places };
}

/* Draws with the graphics card. */
function createGpuPainter(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const programs = new Map();      // by look
  let grid = null;
  let numbers = null;
  function setUp() {
    programs.clear();
    gl.bindVertexArray(gl.createVertexArray());
    grid = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, grid);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  }
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', setUp);
  setUp();

  return (model, look, { origin, cellSize, lamp }) => {
    if (gl.isContextLost()) return;
    if (!programs.has(look)) programs.set(look, compile(gl, look));
    const made = programs.get(look);
    if (!made) return;
    const { columns, rows, first, second } = model;
    if (numbers?.length !== 2 * columns * rows) numbers = new Float32Array(2 * columns * rows);
    for (let i = 0; i < first.length; i++) {
      numbers[2 * i] = first[i];
      numbers[2 * i + 1] = second[i];
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, columns, rows, 0, gl.RG, gl.FLOAT, numbers);
    const { program, places } = made;
    gl.useProgram(program);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(places.screen, canvas.width, canvas.height);
    gl.uniform2f(places.origin, ...origin);
    gl.uniform1f(places.cellSize, cellSize);
    gl.uniform1i(places.hex, model.hex ? 1 : 0);
    gl.uniform3f(places.lamp, ...lamp);
    gl.uniform1f(places.relief, look.relief);
    gl.uniform1f(places.sharpness, look.sharpness);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/* Draws without it: one flat colour per cell, smoothed by the browser. */
function createPlainPainter(canvas) {
  const ctx = canvas.getContext('2d');
  const small = document.createElement('canvas');
  const smallCtx = small.getContext('2d');
  return (model, look, { origin, cellSize }) => {
    const { columns, rows, first, second, hex } = model;
    small.width = columns;
    small.height = rows;
    const image = smallCtx.createImageData(columns, rows);
    for (let i = 0; i < first.length; i++) {
      look.plain(first[i], second[i]).forEach((value, channel) => { image.data[4 * i + channel] = 255 * value; });
    }
    smallCtx.putImageData(image, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const row = Math.sqrt(3) / 2;
    if (hex) ctx.setTransform(cellSize, 0, cellSize / 2, cellSize * row, ...origin);
    else ctx.setTransform(cellSize, 0, 0, cellSize, ...origin);
    ctx.drawImage(small, hex ? -0.5 : 0, hex ? -0.5 : 0);
  };
}

/* The view: one for the page, shared by the stages. */
export function createWorldView(canvas) {
  const paint = createGpuPainter(canvas) || createPlainPainter(canvas);
  let shownBy = null;
  return {
    /* The stage `owner` takes the canvas, or leaves it if it still has it. */
    take(owner) {
      shownBy = owner;
      canvas.classList.add('shown');
    },
    leave(owner) {
      if (shownBy !== owner) return;
      shownBy = null;
      canvas.classList.remove('shown');
    },
    isOf: (owner) => shownBy === owner,

    /* origin, cellSize and lamp in CSS pixels. */
    draw(model, look, { origin, cellSize, lamp }) {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(window.innerWidth * pixelRatio);
      const height = Math.round(window.innerHeight * pixelRatio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      paint(model, look, {
        origin: origin.map((value) => value * pixelRatio),
        cellSize: cellSize * pixelRatio,
        lamp: lamp.map((value) => value * pixelRatio),
      });
    },
  };
}
