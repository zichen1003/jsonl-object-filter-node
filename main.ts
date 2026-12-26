// JSONL object filter.
//
// Reads the single file in INPUT_DIR (default /input) and writes the
// same stem with a .out suffix into OUTPUT_DIR (default /output).
// The output is always created, even when no line survives.
//
// A line is delimited by LF (0x0A) only: a CR is ordinary content and
// stays in the line. A final line without a trailing LF still counts;
// a trailing LF does not create an extra empty line. Lines that parse
// as a JSON object (RFC 8259) are copied through byte for byte, each
// followed by one LF; every other line is dropped. Kept lines are the
// original bytes, never a re-serialization of the parsed value.
//
// Output assembly: consecutive kept lines already sit back to back in
// the input buffer, LFs included, so a whole run of them is emitted as
// one subarray instead of one chunk (plus an LF chunk) per line. Only
// a kept final line that has no LF in the input needs an LF appended.
// The running byte total is handed to Buffer.concat so it does not
// have to re-sum the chunk lengths.

const fs = require("fs");
const path = require("path");

const LF = 10;
const TAB = 9;
const CR = 13;
const SPACE = 32;
const OPEN_BRACE = 123; // '{'
const CLOSE_BRACE = 125; // '}'

// Appended only after a kept final line that has no LF of its own.
// Buffer.concat copies it, so sharing one instance is safe.
const LF_BUFFER = Buffer.from([LF]);

function isJsonObjectLine(line) {
  // Fast path: the common compact line starts with '{' and ends with
  // '}', so neither whitespace scan below is needed at all. (An empty
  // line fails this too: both reads are undefined.)
  if (line[0] !== OPEN_BRACE || line[line.length - 1] !== CLOSE_BRACE) {
    // Cheap pre-check before paying for a full parse: after any JSON
    // whitespace (space, tab, CR -- LF cannot occur inside a line), an
    // object must start with '{'. Anything else cannot be an object.
    let i = 0;
    while (i < line.length) {
      const byte = line[i];
      if (byte !== SPACE && byte !== TAB && byte !== CR) break;
      i += 1;
    }
    if (i >= line.length || line[i] !== OPEN_BRACE) return false;

    // Symmetrically, an object must end with '}' once trailing JSON
    // whitespace is skipped. This rejects trailing junk (e.g. a
    // comment after the closing brace) without a throwing parse.
    let end = line.length - 1;
    while (end > i) {
      const byte = line[end];
      if (byte !== SPACE && byte !== TAB && byte !== CR) break;
      end -= 1;
    }
    if (line[end] !== CLOSE_BRACE) return false;
  }

  let parsed;
  try {
    parsed = JSON.parse(line.toString("utf8"));
  } catch {
    return false; // malformed JSON
  }
  return (
    parsed !== null &&
    typeof parsed === "object" &&
    !Array.isArray(parsed)
  );
}

function filterJsonl(data) {
  const chunks = [];
  let totalLength = 0;
  // Start offset of the current run of consecutive kept lines, or -1.
  // The run is flushed as a single slice when a line is dropped or
  // the input ends; its lines' own LFs are inside that slice.
  let runStart = -1;
  let lineStart = 0;

  for (;;) {
    const lfIndex = data.indexOf(LF, lineStart);
    const isLastSegment = lfIndex === -1;
    const lineEnd = isLastSegment ? data.length : lfIndex;

    // The segment after a trailing LF (or an empty file) is not a line.
    if (isLastSegment && lineStart >= data.length) break;

    if (isJsonObjectLine(data.subarray(lineStart, lineEnd))) {
      if (runStart === -1) runStart = lineStart;
      if (isLastSegment) {
        // Kept, but the input gives it no LF: emit the run so far
        // plus the one LF the output contract requires.
        chunks.push(data.subarray(runStart, data.length), LF_BUFFER);
        totalLength += data.length - runStart + 1;
        runStart = -1;
      }
    } else if (runStart !== -1) {
      // A dropped line ends the run; lineStart is just past the LF
      // of the run's last kept line, so the slice ends exactly there.
      chunks.push(data.subarray(runStart, lineStart));
      totalLength += lineStart - runStart;
      runStart = -1;
    }

    if (isLastSegment) break;
    lineStart = lfIndex + 1;
  }

  if (runStart !== -1) {
    // Input ended with an LF after a kept line: the run already
    // includes that LF.
    chunks.push(data.subarray(runStart, data.length));
    totalLength += data.length - runStart;
  }

  return Buffer.concat(chunks, totalLength);
}

function main() {
  const inputDir = process.env.INPUT_DIR || "/input";
  const outputDir = process.env.OUTPUT_DIR || "/output";

  const sourceName = fs.readdirSync(inputDir)[0];
  const data = fs.readFileSync(path.join(inputDir, sourceName));

  const targetName = sourceName.endsWith(".in")
    ? sourceName.slice(0, -".in".length) + ".out"
    : sourceName + ".out";

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, targetName), filterJsonl(data));
}

main();
