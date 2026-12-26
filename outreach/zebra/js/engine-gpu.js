/* The model on the graphics card, with WebGL2.

   The grid is a texture of floats, one pixel per cell:
     red = how much of U is used up (1 − U) · green = V · blue = how newly grown the cell is, 1 to 0
   Every step draws the next grid into a second texture, reading the first; then they swap.

   createGpuEngine(canvas) returns the engine, or null where the browser cannot do it
   (engine-cpu.js then takes over: it has the same methods). */
import {
  SPREAD_U, SPREAD_V, FEED, BESIDE, CORNER, DROP_EATEN, DROP_V, HOLE_EATEN,
} from './recipe.js';

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

const float = (number) => number.toFixed(6);

/* One triangle that covers the whole texture or screen. */
const VERTEX = `${HEAD}
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

/* One step of the model in every cell. */
const STEP = `${HEAD}
uniform sampler2D grid;
uniform sampler2D holes;     // 1 where nothing may grow
uniform vec2 kill;           // at the left edge of the grid and at the right one: only tools/make-map.html makes them differ
uniform vec2 feed;           // at the first row and at the last one: FEED of recipe.js, unless a stage changes it
uniform float spreadV;       // SPREAD_V of recipe.js, unless stage 2 changes it
uniform float scale;         // of the drawing: the spread of both substances times this
uniform bool openEdges;      // true: beyond the grid there is nothing at all, as in the script
uniform bool sealed;         // true: nothing flows into or out of the cells where nothing may grow
uniform bool extend;         // with sealed: a cell where nothing may grow, beside some where it may, takes their mean
out vec4 next;

ivec2 size;
vec4 here;
vec2 at(ivec2 cell) {
  if (openEdges && (any(lessThan(cell, ivec2(0))) || any(greaterThanEqual(cell, size)))) return vec2(1.0, 0.0);
  ivec2 inside = clamp(cell, ivec2(0), size - 1);
  // sealed: a neighbour where nothing may grow counts as the cell itself
  if (sealed && texelFetch(holes, ivec2(gl_FragCoord.xy), 0).r < 0.5 && texelFetch(holes, inside, 0).r > 0.5) return here.rg;
  return texelFetch(grid, inside, 0).rg;
}

void main() {
  size = textureSize(grid, 0);
  ivec2 cell = ivec2(gl_FragCoord.xy);
  here = texelFetch(grid, cell, 0);
  vec2 spread = ${float(BESIDE)} * (at(cell + ivec2(1, 0)) + at(cell - ivec2(1, 0)) + at(cell + ivec2(0, 1)) + at(cell - ivec2(0, 1)))
    + ${float(CORNER)} * (at(cell + ivec2(1, 1)) + at(cell - ivec2(1, 1)) + at(cell + ivec2(1, -1)) + at(cell + ivec2(-1, 1)))
    - here.rg;
  float eaten = here.r;
  float v = here.g;
  float bite = (1.0 - eaten) * v * v;
  vec2 along = gl_FragCoord.xy / vec2(size);
  float feedHere = mix(feed.x, feed.y, along.y);
  float killHere = mix(kill.x, kill.y, along.x);
  next.r = eaten + scale * ${float(SPREAD_U)} * spread.r + bite - feedHere * eaten;
  next.g = v + scale * spreadV * spread.g + bite - (feedHere + killHere) * v;
  next.rg = mix(next.rg, vec2(${float(HOLE_EATEN)}, 0.0), 0.15 * texelFetch(holes, cell, 0).r);
  // extend: the picture blends a few cells around each pixel, so that at the edge of a silhouette
  // it would mix in the empty cells outside it; these copy the cells inside instead. Nothing flows
  // from them into the silhouette when it is sealed, so this changes only the picture.
  if (extend && sealed && texelFetch(holes, cell, 0).r > 0.5) {
    vec2 sum = vec2(0.0);
    float count = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      ivec2 other = clamp(cell + ivec2(i, j), ivec2(0), size - 1);
      if (texelFetch(holes, other, 0).r < 0.5) {
        sum += texelFetch(grid, other, 0).rg;
        count += 1.0;
      }
    }
    if (count > 0.0) next.rg = sum / count;
  }
  // new where V is absent; from the moment V arrives, it ages
  next.b = next.g > 0.1 ? here.b * 0.9995 : mix(here.b, 1.0, 0.02);
  next.a = 1.0;
}`;

/* A stroke of the finger from a to b: drops of V, or a clean wipe. */
const STROKE = `${HEAD}
uniform sampler2D grid;
uniform vec2 a;
uniform vec2 b;
uniform float radius;        // cells
uniform bool wipe;
uniform float seed;
out vec4 next;
void main() {
  next = texelFetch(grid, ivec2(gl_FragCoord.xy), 0);
  vec2 along = b - a;
  vec2 from = gl_FragCoord.xy - a;
  vec2 off = from - along * clamp(dot(from, along) / max(dot(along, along), 1e-6), 0.0, 1.0);
  float angle = atan(off.y, off.x);
  // a drop is never perfectly round: that is why no two drawings are the same
  float edge = wipe ? radius : radius * (1.0 + 0.16 * sin(2.0 * angle + seed) + 0.12 * sin(3.0 * angle + 2.7 * seed));
  if (length(off) > edge) return;
  if (wipe) next = vec4(0.0, 0.0, 1.0, 1.0);
  else next = vec4(${float(DROP_EATEN)}, ${float(DROP_V)}, 1.0, 1.0);
}`;

/* The old grid, kept at the same place in a grid of another size, or of other cells:
   one new cell is `ratio` old ones wide, and the corner of the new grid is at `origin`, in old cells
   (0 but when the picture is stretched, see resize). */
const COPY = `${HEAD}
uniform sampler2D grid;
uniform float ratio;
uniform vec2 origin;
out vec4 next;
void main() {
  ivec2 cell = ivec2(floor(origin + gl_FragCoord.xy * ratio));
  next = all(lessThan(cell, textureSize(grid, 0))) && all(greaterThanEqual(cell, ivec2(0)))
    ? texelFetch(grid, cell, 0) : vec4(0.0, 0.0, 1.0, 1.0);
}`;

/* The picture. The grid is coarser than the screen: each pixel blends the 4 × 4 cells around it
   with a smooth curve (a cubic B-spline), which also gives the slope, and the slope gives the light. */
const PICTURE = `${HEAD}
uniform sampler2D grid;
uniform sampler2D shape;     // the silhouette, sharp
uniform sampler2D volume;    // how far the body under the silhouette stands out: 0 outside, 1 deep inside
uniform vec3 lamp;           // where the light is: x, y and height, in pixels
uniform float stripeCells;   // cells from one stripe to the next
uniform float relief;        // how far the substance stands up
uniform vec2 screen;         // pixels
uniform vec2 cellsPerPixel;
uniform vec3 ink;
uniform vec3 deep;
uniform vec3 light;
uniform vec3 fresh;
uniform vec3 body;
uniform float bodyAlpha;
uniform float shapeAmount;
uniform vec3 water;
out vec4 color;

vec4 weights(float t) {
  float s = 1.0 - t;
  return vec4(s * s * s, 3.0 * t * t * t - 6.0 * t * t + 4.0, 3.0 * s * s * s - 6.0 * s * s + 4.0, t * t * t) / 6.0;
}
vec4 slopes(float t) {
  float s = 1.0 - t;
  return vec4(-0.5 * s * s, 1.5 * t * t - 2.0 * t, -1.5 * s * s + 2.0 * s, 0.5 * t * t);
}

/* How much substance there is at a place, in cells: the four cells around it, blended. */
float amount(vec2 place) {
  ivec2 corner = ivec2(floor(place));
  vec2 t = fract(place);
  ivec2 last = textureSize(grid, 0) - 1;
  float a = texelFetch(grid, clamp(corner, ivec2(0), last), 0).g;
  float b = texelFetch(grid, clamp(corner + ivec2(1, 0), ivec2(0), last), 0).g;
  float c = texelFetch(grid, clamp(corner + ivec2(0, 1), ivec2(0), last), 0).g;
  float d = texelFetch(grid, clamp(corner + ivec2(1, 1), ivec2(0), last), 0).g;
  return mix(mix(a, b, t.x), mix(c, d, t.x), t.y);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, screen.y - gl_FragCoord.y);
  vec2 place = pixel * cellsPerPixel - 0.5;
  ivec2 corner = ivec2(floor(place));
  vec2 t = place - floor(place);
  vec4 wx = weights(t.x), wy = weights(t.y), sx = slopes(t.x), sy = slopes(t.y);
  ivec2 last = textureSize(grid, 0) - 1;
  vec3 cell = vec3(0.0);
  vec2 slope = vec2(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
    vec3 value = texelFetch(grid, clamp(corner + ivec2(i - 1, j - 1), ivec2(0), last), 0).rgb;
    cell += wx[i] * wy[j] * value;
    slope += vec2(sx[i] * wy[j], wx[i] * sy[j]) * value.g;
  }

  // the body under a silhouette is round: its own slope, which light and shadow follow
  vec2 texel = 1.0 / vec2(textureSize(volume, 0));
  vec2 spot = pixel / screen;
  vec2 bodySlope = shapeAmount * 7.0 * vec2(
    texture(volume, spot + vec2(texel.x, 0.0)).r - texture(volume, spot - vec2(texel.x, 0.0)).r,
    texture(volume, spot + vec2(0.0, texel.y)).r - texture(volume, spot - vec2(0.0, texel.y)).r);

  // the substance stands up from the ground like enamel, and a lamp above the page lights it
  float height = cell.g;
  float there = smoothstep(0.055, 0.125, height);
  vec3 toLamp = normalize(vec3(lamp.xy - pixel, lamp.z));
  vec3 half_ = normalize(toLamp + vec3(0.0, 0.0, 1.0));
  vec3 normal = normalize(vec3(-slope * relief * 0.7 * stripeCells - bodySlope, 1.0));
  float lit = max(dot(normal, toLamp), 0.0);
  float glint = max(dot(normal, half_), 0.0);

  // deeper at the foot of a stripe, and here and there across the page
  vec2 drift = pixel / max(screen.x, screen.y);
  float warm = 0.5 + 0.5 * sin(5.0 * drift.x + 2.0 * sin(4.0 * drift.y)) * sin(4.0 * drift.y + 1.3);
  vec3 skin = mix(deep, ink, smoothstep(0.08, 0.3, height) * (1.0 - 0.55 * warm));
  skin = mix(skin, fresh, 0.85 * smoothstep(0.35, 0.95, cell.b));
  skin = skin * (0.42 + 0.78 * lit);
  skin += light * (0.16 * pow(glint, 14.0) + 0.42 * relief * pow(glint, 90.0));
  // a little of the blue around it comes back from the sides
  skin += water * 0.2 * (1.0 - normal.z);

  // the shadow of the stripes on the ground, away from the lamp
  vec2 away = toLamp.xy * stripeCells;
  float shadow = smoothstep(0.03, 0.22, 0.5 * (amount(place + 0.2 * away) + amount(place + 0.36 * away)));

  float damp = 0.55 * smoothstep(0.02, 0.45, cell.r);
  vec4 ground = mix(vec4(water, 1.0) * damp, vec4(body, 1.0), bodyAlpha);
  ground.rgb *= mix(1.0, 0.6 + 0.46 * max(dot(normalize(vec3(-bodySlope, 1.0)), toLamp), 0.0), bodyAlpha);
  ground = mix(ground, vec4(water * 0.12, 1.0), 0.55 * mix(1.0, 0.6, bodyAlpha) * shadow);
  color = mix(ground, vec4(skin, 1.0), there);
  color *= mix(1.0, texture(shape, gl_FragCoord.xy / screen).a, shapeAmount);
}`;

function compile(gl, vertexSource, fragmentSource) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const places = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(program, i);
    places[name] = gl.getUniformLocation(program, name);
  }
  return { program, places };
}

export function createGpuEngine(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  gl.getExtension('EXT_color_buffer_float');

  const programs = {
    step: compile(gl, VERTEX, STEP),
    stroke: compile(gl, VERTEX, STROKE),
    copy: compile(gl, VERTEX, COPY),
    picture: compile(gl, VERTEX, PICTURE),
  };
  if (Object.values(programs).includes(null)) return null;
  gl.bindVertexArray(gl.createVertexArray());

  /* ---------- textures ---------- */

  function newTexture(filter) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  /* A grid the card can draw into, or null if it cannot draw floats of this kind. */
  function newGrid(format, columns, rows) {
    const texture = newTexture(gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, columns, rows);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const works = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (works) {
      gl.clearBufferfv(gl.COLOR, 0, [0, 0, 1, 1]);
      return { texture, frame, columns, rows };
    }
    gl.deleteTexture(texture);
    gl.deleteFramebuffer(frame);
    return null;
  }

  function dropGrid(grid) {
    gl.deleteTexture(grid.texture);
    gl.deleteFramebuffer(grid.frame);
  }

  // Only full 32-bit floats: 16-bit floats drift visibly from the script within a few thousand steps.
  // Where the card cannot draw into 32-bit floats, this returns null and engine-cpu.js takes over.
  const format = gl.RGBA32F;
  const trial = newGrid(format, 4, 4);
  if (trial === null) return null;
  dropGrid(trial);

  let now = null;      // the grid as it is
  let next = null;     // where the next step is drawn
  const holes = newTexture(gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]));
  const shape = newTexture(gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

  const volume = newTexture(gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array([0]));

  /* ---------- drawing ---------- */

  function use(program, textures) {
    gl.useProgram(program.program);
    textures.forEach(([name, texture], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(program.places[name], unit);
    });
    gl.activeTexture(gl.TEXTURE0);
    return program.places;
  }

  function drawInto(target) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.viewport(0, 0, target.columns, target.rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function swap() {
    [now, next] = [next, now];
  }

  /* `from` copied into `to`: see COPY. */
  function copy(from, to, ratio, origin) {
    const places = use(programs.copy, [['grid', from.texture]]);
    gl.uniform1f(places.ratio, ratio);
    gl.uniform2f(places.origin, origin[0], origin[1]);
    drawInto(to);
  }

  return {
    kind: 'gpu32',
    coarse: 1,

    /* Gives the grid this many columns and rows, keeping what is alive in it.
       ratio: the size of the new cells, in old cells.
       origin: [x, y], where the corner of the new grid falls in the old one, in old cells; with the
       same size and a ratio under 1, the picture is stretched (the angelfish of stage 3 grows). */
    resize(columns, rows, ratio = 1, origin = [0, 0]) {
      if (now && now.columns === columns && now.rows === rows && ratio === 1 && !origin[0] && !origin[1]) return;
      const before = now;
      if (next) dropGrid(next);
      now = newGrid(format, columns, rows);
      next = newGrid(format, columns, rows);
      if (!before) return;
      copy(before, now, ratio, origin);
      dropGrid(before);
    },

    /* A copy of the picture as it is, to put it back later: in 16-bit floats, half the room, which is enough where
       no step is taken on it. forget() frees it. */
    keep() {
      const kept = newGrid(gl.RGBA16F, now.columns, now.rows) ?? newGrid(format, now.columns, now.rows);
      copy(now, kept, 1, [0, 0]);
      return kept;
    },
    /* That picture again, on a grid of this many columns and rows, whose cells are `ratio` of its own wide. */
    putBack(kept, columns, rows, ratio) {
      if (now.columns !== columns || now.rows !== rows) {
        dropGrid(now);
        dropGrid(next);
        now = newGrid(format, columns, rows);
        next = newGrid(format, columns, rows);
      }
      copy(kept, now, ratio, [0, 0]);
    },
    forget(kept) {
      dropGrid(kept);
    },

    /* bytes: one per cell, row by row from the top: 255 where nothing may grow. */
    setHoles(bytes) {
      gl.bindTexture(gl.TEXTURE_2D, holes);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, now.columns, now.rows, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
    },

    /* A silhouette: a canvas of the size of the screen, opaque inside it.
       The picture shows only there when shapeAmount is 1, everywhere when it is 0 (see draw).
       body: { columns, rows, heights }: the volume of it, on a coarse grid over the screen. */
    setShape(drawing, body) {
      gl.bindTexture(gl.TEXTURE_2D, shape);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawing);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.bindTexture(gl.TEXTURE_2D, volume);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, body.columns, body.rows, 0, gl.RED, gl.FLOAT, body.heights);
    },

    /* Drops along the segment from (ax, ay) to (bx, by), in cells; or, with wipe, nothing left there. */
    stroke({ ax, ay, bx, by, radius, wipe = false, seed = Math.random() * 100 }) {
      const places = use(programs.stroke, [['grid', now.texture]]);
      gl.uniform2f(places.a, ax, ay);
      gl.uniform2f(places.b, bx, by);
      gl.uniform1f(places.radius, radius);
      gl.uniform1i(places.wipe, wipe ? 1 : 0);
      gl.uniform1f(places.seed, seed);
      drawInto(next);
      swap();
    },

    /* kill and feed: a number, the same in the whole grid; or [from, to], a map: kill then goes from
       one to the other from left to right, and feed from the first row to the last. */
    step(count, { kill, scale, feed = FEED, spreadV = SPREAD_V, openEdges = false, sealed = false, extend = false }) {
      const places = use(programs.step, [['grid', now.texture], ['holes', holes]]);
      gl.uniform2f(places.kill, ...[kill, kill].flat().slice(0, 2));
      gl.uniform2f(places.feed, ...[feed, feed].flat().slice(0, 2));
      gl.uniform1f(places.spreadV, spreadV);
      gl.uniform1f(places.scale, scale);
      gl.uniform1i(places.openEdges, openEdges ? 1 : 0);
      gl.uniform1i(places.sealed, sealed ? 1 : 0);
      gl.uniform1i(places.extend, extend ? 1 : 0);
      for (let i = 0; i < count; i++) {
        gl.bindTexture(gl.TEXTURE_2D, now.texture);
        drawInto(next);
        swap();
      }
    },

    /* look: ink, deep, light, fresh, water and body as [r, g, b] from 0 to 1, and three numbers,
       bodyAlpha (how much the ground is a body, and not the page), shapeAmount and relief.
       lamp: [x, y, height] in pixels of the canvas. stripeCells: cells from one stripe to the next. */
    draw(look, lamp, stripeCells) {
      const places = use(programs.picture, [['grid', now.texture], ['shape', shape], ['volume', volume]]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(places.screen, canvas.width, canvas.height);
      gl.uniform2f(places.cellsPerPixel, now.columns / canvas.width, now.rows / canvas.height);
      for (const name of ['ink', 'deep', 'light', 'fresh', 'water', 'body']) gl.uniform3fv(places[name], look[name]);
      gl.uniform1f(places.bodyAlpha, look.bodyAlpha);
      gl.uniform1f(places.shapeAmount, look.shapeAmount);
      gl.uniform1f(places.relief, look.relief);
      gl.uniform3fv(places.lamp, lamp);
      gl.uniform1f(places.stripeCells, stripeCells);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },

    /* The grid as numbers, four per cell. */
    read() {
      const numbers = new Float32Array(now.columns * now.rows * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, now.frame);
      gl.readPixels(0, 0, now.columns, now.rows, gl.RGBA, gl.FLOAT, numbers);
      return numbers;
    },
  };
}
