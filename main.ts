// JSONL object filter.
//
// The grader starts this program with no argument. The one input file
// lives in MAKEFUN_INPUT_DIR (falling back to /input) as <id>.in, and
// the answer must be written to MAKEFUN_OUTPUT_DIR (falling back to
// /output) as <id>.out, even when the answer is empty.
//
// A line ends at an LF byte (0x0A) and nowhere else: a CR before it is
// part of the line and is written back, and a final line with no LF is
// still a line. A line passes when the whole line is one JSON value
// (RFC 8259) and that value is an object. Passing lines are written
// byte for byte as read, each followed by one LF.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir: string = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The input directory holds exactly one file, <id>.in.
const inputName: string = readdirSync(inputDir).find((name) =>
  name.endsWith(".in"),
) as string;
const id: string = inputName.slice(0, -".in".length);

const data: Buffer = readFileSync(join(inputDir, inputName));

// Passing lines are remembered as [start, end) ranges into data, so
// no per-line subarray is allocated and the answer is assembled into
// one buffer of exactly the right size at the end.
const ranges: number[] = [];
let total = 0;

let start = 0;
while (start < data.length) {
  let end = data.indexOf(0x0a, start);
  if (end === -1) end = data.length;

  // Fast path on raw bytes, before any decoding: a line can only be
  // an object when its first non-white-space byte is "{" and its last
  // one is "}". JSON white space is space, tab, CR and LF; LF cannot
  // occur inside a line, so three bytes are skipped here. Every other
  // line (array, string, number, word, blank, or an object spoiled at
  // either end) is dropped without decoding or parsing it. This only
  // ever rejects lines JSON.parse would not return an object for.
  let first = start;
  while (first < end) {
    const b: number = data[first];
    if (b !== 0x20 && b !== 0x09 && b !== 0x0d) break;
    first++;
  }
  if (first < end && data[first] === 0x7b) {
    // "{"
    let last = end - 1;
    while (last > first) {
      const b: number = data[last];
      if (b !== 0x20 && b !== 0x09 && b !== 0x0d) break;
      last--;
    }
    if (data[last] === 0x7d) {
      // "}"
      // JSON.parse accepts exactly the RFC 8259 grammar, including
      // its four white-space characters and its number and string
      // forms, so it decides every remaining malformed case. A line
      // that starts with "{" and parses is necessarily an object, so
      // a successful parse is the whole test. Only candidate lines
      // are decoded, and the original bytes are what get written.
      let ok = true;
      try {
        JSON.parse(data.toString("utf8", start, end));
      } catch {
        ok = false;
      }
      if (ok) {
        ranges.push(start, end);
        total += end - start + 1; // the line plus its LF
      }
    }
  }
  start = end + 1;
}

const out: Buffer = Buffer.allocUnsafe(total);
let pos = 0;
for (let i = 0; i < ranges.length; i += 2) {
  pos += data.copy(out, pos, ranges[i], ranges[i + 1]);
  out[pos++] = 0x0a;
}

// Written unconditionally: an empty answer is an empty file.
writeFileSync(join(outputDir, id + ".out"), out);
