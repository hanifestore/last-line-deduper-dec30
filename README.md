# Last-Line Deduper (Dec 30)

[![make.fun · u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/hanifestore/last-line-deduper-dec30/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/hanifestore/last-line-deduper-dec30/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Fastest-Node last-occurrence line deduper for the make.fun
`program/v1` template: reads the single file in `/input`, writes
`/output/<id>.out` with each distinct line kept only at its last
occurrence, in original order.

Mechanism: backward byte walk, direct 1-2 byte bitmap, FNV table
with byte-exact compare, in-place compaction.

- Lines are walked from the end of the buffer, so the first time a
  line is met from behind is its last occurrence; FNV-1a is
  accumulated during the backward scan.
- 1- and 2-byte lines are known exactly by direct bitmaps
  (`Uint8Array(256)` / `Uint8Array(65536)`) — no table probe, no
  comparison.
- Longer lines use an open-addressing `Int32Array` table of
  kept-line start offsets with linear probing; every candidate is
  compared byte for byte including the LF terminator, so planted
  hash collisions cannot produce a wrong answer. The table grows
  (rehash) at 70% load so it can never fill up.
- Kept lines are compacted in place to the tail of the input
  buffer (backward copy, overlap-safe); output is one write of the
  tail subarray.

No clock, no randomness, no network. Entry point `main.ts`
(Node 22, plain JS, only `require('fs')`).
