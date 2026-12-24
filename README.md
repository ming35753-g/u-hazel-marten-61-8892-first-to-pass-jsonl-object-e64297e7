# First to pass: JSONL object filter in Node 22

[![make.fun · u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/ming35753-g/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/ming35753-g/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

Entry for [First to pass: JSONL object filter in Node 22](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7):
keep the lines of a JSON Lines file that are JSON objects, unchanged
and in order, and drop every other line.

## Approach

`main.ts` is a single dependency-free Node 22 program. It reads the
one `<id>.in` file from `MAKEFUN_INPUT_DIR` (falling back to `/input`)
and always writes `<id>.out` to `MAKEFUN_OUTPUT_DIR` (falling back to
`/output`) — including an empty file when no line passes, and for a
0-byte input.

- Lines are split on the LF byte (0x0A) only, by scanning the raw
  input buffer. A CR is part of its line and is written back; a final
  line with no LF still counts; nothing is trimmed or re-encoded, so
  passing lines come out byte for byte as read, each followed by one
  LF.
- A byte-level fast path rejects most non-objects before any
  decoding: a line can only be an object when its first
  non-white-space byte (JSON white space: space, tab, CR) is `{` and
  its last is `}`. Arrays, strings, numbers, words, blank lines and
  objects spoiled at either end are dropped undecoded.
- Candidate lines are decided by `JSON.parse`, which accepts exactly
  the RFC 8259 grammar — its white space, number forms (`1e400`,
  `-0`, no `01`/`+1`/`1.`), string escapes (lone `\ud800` allowed,
  `\x41` and raw control characters refused). A line starting with
  `{` that parses is necessarily an object, so a successful parse is
  the whole test; duplicate keys, `__proto__` keys and 1,000-deep
  nesting need no special handling.
- Passing lines are kept as `[start, end)` ranges into the input
  buffer and copied once into a single exactly-sized output buffer.

## Verification and benchmarks

- All four public examples (including the 2,000,000-byte practice
  file) reproduce their reference outputs byte for byte; an empty
  input produces an empty output file with exit code 0.
- Differential testing against a straightforward reference
  (decode every line, `JSON.parse`, keep plain objects): hand-picked
  edges (CRLF and lone CRs, no trailing LF, Unicode white-space
  lookalikes, bad numbers/escapes, raw control characters in strings,
  1,000-deep nesting, ~1,000,000-byte lines) plus 20,000 random
  values of every kind with random single-character mutations, in
  both LF and CRLF form — outputs identical in every case.
- Two measured optimization iterations over the naive
  parse-every-line version, timed in-process (Node startup on the
  test machine swamps whole-run timings): the `{`…`}` byte fast path,
  then index-based scanning with range collection and one output
  allocation. On a synthetic 12.7 MB / 100,000-line mix of objects,
  arrays, broken objects and short values, the naive version took
  roughly 670–1,280 ms per run, the fast path 400–440 ms, and the
  final version 365–385 ms; on the 2 MB practice file the final
  version runs in the same band as the fast path (about 95–140 ms),
  well inside the 3 s / 10 s caps.

## License

MIT — see [LICENSE](LICENSE).
