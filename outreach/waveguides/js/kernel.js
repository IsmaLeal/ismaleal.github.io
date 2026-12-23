/* The two sums of the simulation (fdtd.js) written for the processor itself, in WebAssembly, four cells at a
   time: several times faster than the same loops in JavaScript, which is what a modest phone needs. The program
   is so short that it is put together here, byte by byte, instead of being kept in a file made by another
   tool. A browser that cannot run it (kernel() gives null) uses the loops of fdtd.js, with the same result.
   Codes: WebAssembly Core Specification 2.0, section 5 (binary format). */

const I32 = 0x7f;
const F32 = 0x7d;
const V128 = 0x7b;
const ADD = [0xfd, 0xe4, 0x01];                         // of four numbers with four numbers
const SUB = [0xfd, 0xe5, 0x01];
const MUL = [0xfd, 0xe6, 0x01];
const load = (offset = 0) => [0xfd, 0x00, 0x02, offset];
const STORE = [0xfd, 0x0b, 0x02, 0x00];
const get = (n) => [0x20, n];
const set = (n) => [0x21, n];
const number = (n) => [0x41, n];                        // from 0 to 63
const PLUS = 0x6a;                                      // of whole numbers: places in the memory
const MINUS = 0x6b;
const forward = (n) => [...get(n), ...number(16), PLUS, ...set(n)];     // four cells on

/* One row of Hz: Hz += Δt · [ (Ex below − Ex) − (Ey to the right − Ey) ].
   0: place of Hz, 1: of Ex, 2: of Ey, 3: from a row to the next, 4: where Hz ends, 5: Δt; 6: Δt, four times. */
const magnetic = [
  ...get(5), 0xfd, 0x13, ...set(6),
  0x03, 0x40,
  ...get(0), ...get(0), ...load(), ...get(6),
  ...get(1), ...get(3), PLUS, ...load(), ...get(1), ...load(), ...SUB,
  ...get(2), ...load(4), ...SUB, ...get(2), ...load(), ...ADD,
  ...MUL, ...ADD, ...STORE,
  ...forward(1), ...forward(2), ...forward(0),
  ...get(0), ...get(4), 0x49, 0x0d, 0x00,
  0x0b,
];

/* One row of Ex and Ey: Ex += cx · (Hz − Hz above); Ey −= cy · (Hz − Hz to the left).
   0: place of Hz, 1: of Ex, 2: of Ey, 3: of cx, 4: of cy, 5: from a row to the next, 6: where Hz ends; 7: Hz. */
const electric = [
  0x03, 0x40,
  ...get(0), ...load(), ...set(7),
  ...get(1), ...get(1), ...load(), ...get(3), ...load(), ...get(7), ...get(0), ...get(5), MINUS, ...load(), ...SUB, ...MUL, ...ADD, ...STORE,
  ...get(2), ...get(2), ...load(), ...get(4), ...load(), ...get(7), ...get(0), ...number(4), MINUS, ...load(), ...SUB, ...MUL, ...SUB, ...STORE,
  ...forward(1), ...forward(2), ...forward(3), ...forward(4), ...forward(0),
  ...get(0), ...get(6), 0x49, 0x0d, 0x00,
  0x0b,
];

const size = (n) => (n < 128 ? [n] : [(n & 127) | 128, n >> 7]);
const section = (id, body) => [id, ...size(body.length), ...body];
const name = (word) => [word.length, ...[...word].map((c) => c.charCodeAt(0))];
const code = (body) => { const whole = [1, 1, V128, ...body, 0x0b]; return [...size(whole.length), ...whole]; };

const bytes = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 1, 0, 0, 0,
  ...section(1, [2, 0x60, 6, I32, I32, I32, I32, I32, F32, 0, 0x60, 7, I32, I32, I32, I32, I32, I32, I32, 0]),
  ...section(2, [1, ...name("js"), ...name("memory"), 2, 0, 1]),
  ...section(3, [2, 0, 1]),
  ...section(7, [2, ...name("magnetic"), 0, 0, ...name("electric"), 0, 1]),
  ...section(10, [2, ...code(magnetic), ...code(electric)]),
]);

let program;                                             // undefined: not tried yet; null: this browser cannot

/* Room for some lists of size numbers each, and the two sums that work on it: { lists, magnetic, electric },
   or null. */
export function kernel(count, cells) {
  try {
    if (program === undefined) program = new WebAssembly.Module(bytes);
    if (!program) return null;
    const memory = new WebAssembly.Memory({ initial: Math.ceil((count * cells * 4) / 65536) });
    const { magnetic: h, electric: e } = new WebAssembly.Instance(program, { js: { memory } }).exports;
    return { lists: Array.from({ length: count }, (_, n) => new Float32Array(memory.buffer, n * cells * 4, cells)), magnetic: h, electric: e };
  } catch {
    program = program || null;
    return null;
  }
}
