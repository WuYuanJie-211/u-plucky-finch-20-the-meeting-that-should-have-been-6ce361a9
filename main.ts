// The Meeting That Should Have Been an Email — one-line entry.
//
// One joke, at most 200 characters. The line is validated here
// (UTF-8, exactly one line, not blank, 1-200 characters) and then
// written to /output/entry.txt. Any validation failure aborts
// before anything is written and exits non-zero.
//
// After writing we force the file to 0644 and verify the permission
// bits during the read-back check, because the grader's output
// checker reads this file as a different identity and a strict
// umask would otherwise leave it unreadable (0600).

import { chmodSync, statSync } from "node:fs";

const ENTRY =
  "Forty-five minutes, nine people, one slide — and the slide just said: 'Let's circle back next Tuesday.'";

const OUTPUT_PATH = "/output/entry.txt";
const MAX_CHARS = 200;

function fail(message: string): never {
  console.error(`entry rejected: ${message}`);
  process.exit(1);
}

// Count characters as Unicode code points, not UTF-16 code units,
// so an astral character counts as one.
const charCount = [...ENTRY].length;

if (ENTRY.trim().length === 0) {
  fail("entry is blank");
}
if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
  fail("entry must be exactly one line");
}
if (charCount < 1 || charCount > MAX_CHARS) {
  fail(`entry is ${charCount} characters, must be 1-${MAX_CHARS}`);
}

// A one-line joke must not smuggle in invisible control characters
// (tabs, bells, escape sequences) that a judge would never see but
// that would change what the entry actually contains.
for (const ch of ENTRY) {
  const code = ch.codePointAt(0)!;
  if (code < 0x20 || code === 0x7f) {
    fail(`entry contains a control character (U+${code.toString(16).padStart(4, "0")})`);
  }
}

// UTF-8 round-trip: encoding then decoding must reproduce the line.
const encoded = new TextEncoder().encode(ENTRY);
if (new TextDecoder("utf-8", { fatal: true }).decode(encoded) !== ENTRY) {
  fail("entry is not valid UTF-8");
}

await Bun.write(Bun.file(OUTPUT_PATH), encoded);

// The grader's output checker reads this file as a different
// identity, so the file must be world-readable regardless of the
// umask in effect when the entrypoint runs.
chmodSync(OUTPUT_PATH, 0o644);

// Read-back check: the file on disk must decode as UTF-8 and match
// the validated line exactly, with the exact expected byte length,
// otherwise the run fails loudly instead of silently shipping a
// truncated or corrupted entry.
const written = await Bun.file(OUTPUT_PATH).text();
if (written !== ENTRY) {
  console.error(
    `entry rejected: read-back mismatch (wrote ${[...written].length} characters, expected ${charCount})`,
  );
  process.exit(1);
}
const writtenBytes = new TextEncoder().encode(written).length;
if (writtenBytes !== encoded.length) {
  console.error(
    `entry rejected: read-back byte length ${writtenBytes}, expected ${encoded.length}`,
  );
  process.exit(1);
}

// Permission check: the output file must be exactly 0644 so the
// grader's output checker (a different identity) can read it. If the
// bits are wrong, abort loudly rather than shipping an unreadable file.
const mode = statSync(OUTPUT_PATH).mode & 0o777;
if (mode !== 0o644) {
  console.error(
    `entry rejected: output file mode is ${mode.toString(8)}, expected 644`,
  );
  process.exit(1);
}

console.log(`wrote ${charCount} characters to ${OUTPUT_PATH}`);
