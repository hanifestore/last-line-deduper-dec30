// Last-Line Deduper: backward byte walk with a direct 1-2 byte bitmap,
// an FNV-1a open-addressing table for longer lines (every candidate
// compared byte for byte, LF terminator included), and kept lines
// compacted in place from the end of the buffer.
const fs = require('fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir)[0];
const id = name.endsWith('.in') ? name.slice(0, -3) : name;
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;
const u = new Uint8Array(buf.buffer, buf.byteOffset, n);

// Table of kept-line start offsets (+1, so 0 marks an empty slot).
// Sized from the file; grows at 70% load so it can never fill up.
let cap = 16;
while (cap < n / 6) cap <<= 1;
let mask = cap - 1;
let table = new Int32Array(cap);
let count = 0;
let limit = (cap * 0.7) | 0;

// Lines of one or two bytes are known exactly by a direct bitmap:
// no hash table, no comparison.
const seen1 = new Uint8Array(256);
const seen2 = new Uint8Array(65536);

function grow() {
  const old = table;
  cap <<= 1;
  mask = cap - 1;
  limit = (cap * 0.7) | 0;
  table = new Int32Array(cap);
  for (let k = 0; k < old.length; k++) {
    const sp = old[k];
    if (sp === 0) continue;
    const ds = sp - 1;
    let h = 2166136261;
    for (let j = ds; u[j] !== 10; j++) h = Math.imul(h ^ u[j], 16777619);
    let idx = ((h ^ (h >>> 16)) >>> 0) & mask;
    while (table[idx] !== 0) idx = (idx + 1) & mask;
    table[idx] = sp;
  }
}

// Walk lines from the end: the first time a line is met from behind is
// its last occurrence, so kept lines are exactly the new ones met.
// Kept lines are copied to the tail (write pointer w); the destination
// is never below the source, and copying backwards is overlap-safe.
// Table offsets point at the compacted copies, which never move again.
let w = n;
let e = n - 1; // index of the current line's LF
while (e >= 0) {
  let i = e - 1;
  let h = 2166136261;
  while (i >= 0) {
    const b = u[i];
    if (b === 10) break;
    h = Math.imul(h ^ b, 16777619);
    i--;
  }
  const s = i + 1;
  const len = e - s;
  if (len === 2) {
    const k = u[s] * 256 + u[s + 1];
    if (!seen2[k]) {
      seen2[k] = 1;
      const nw = w - 3;
      u[nw + 2] = 10;
      u[nw + 1] = u[s + 1];
      u[nw] = u[s];
      w = nw;
    }
  } else if (len === 1) {
    const k = u[s];
    if (!seen1[k]) {
      seen1[k] = 1;
      const nw = w - 2;
      u[nw + 1] = 10;
      u[nw] = k;
      w = nw;
    }
  } else {
    let idx = ((h ^ (h >>> 16)) >>> 0) & mask;
    for (;;) {
      const sp = table[idx];
      if (sp === 0) {
        const nw = w - len - 1;
        for (let j = len; j >= 0; j--) u[nw + j] = u[s + j];
        table[idx] = nw + 1;
        w = nw;
        if (++count > limit) grow();
        break;
      }
      // Byte-exact compare, LF terminator included: equal only when
      // every byte and the length agree.
      const ds = sp - 1;
      let j = 0;
      while (u[ds + j] === u[s + j]) {
        if (u[s + j] === 10) { j = -1; break; }
        j++;
      }
      if (j < 0) break; // duplicate: an identical line was kept later
      idx = (idx + 1) & mask;
    }
  }
  e = i;
}

fs.writeFileSync(outDir + '/' + id + '.out', buf.subarray(w));
