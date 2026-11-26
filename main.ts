// The Meeting That Should Have Been an Email — one-line entry.
//
// Writes a single joke (one line, plain text, at most 200 characters)
// to /output/entry.txt, then re-reads the file and verifies it matches
// the line byte-for-byte. Exits 0 only on an exact match.

import { chmodSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";

const ENTRY: string =
  "Dave unmuted to say 'as per my email,' then read his email aloud for eleven minutes.";

const OUTPUT_PATH = "/output/entry.txt";
const MAX_CHARS = 200;

// Gate check (competition rule: 1-200 characters, one line, not blank).
// Count Unicode code points so an astral character counts as one.
// Any violation aborts before anything is written.
const charCount: number = [...ENTRY].length;
if (ENTRY.trim().length === 0) {
  fail("entry is blank");
}
if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
  fail("entry must be exactly one line");
}
if (charCount < 1 || charCount > MAX_CHARS) {
  fail(`entry is ${charCount} characters, must be 1-${MAX_CHARS}`);
}

function fail(message: string): never {
  console.error(`entry rejected: ${message}`);
  process.exit(1);
}

mkdirSync("/output", { recursive: true });

// Write the output file directly, never via a temp file + rename,
// then force mode 0644 so the grader can read it under any umask.
writeFileSync(OUTPUT_PATH, ENTRY, "utf8");
chmodSync(OUTPUT_PATH, 0o644);

// Read-back check: the file on disk must match the line exactly.
const written: string = readFileSync(OUTPUT_PATH, "utf8");
if (written !== ENTRY) {
  fail("read-back mismatch: file content differs from entry line");
}

const writtenBytes: number = Buffer.byteLength(written, "utf8");
const entryBytes: number = Buffer.byteLength(ENTRY, "utf8");
if (writtenBytes !== entryBytes) {
  fail(`read-back byte length ${writtenBytes}, expected ${entryBytes}`);
}

// Permission self-check: the output file must be exactly 0644, or the
// run fails loudly instead of shipping a file the grader cannot read.
const mode: number = statSync(OUTPUT_PATH).mode & 0o777;
if (mode !== 0o644) {
  fail(`output file mode is ${mode.toString(8)}, expected 644`);
}

console.log(`wrote ${[...ENTRY].length} characters to ${OUTPUT_PATH}`);
