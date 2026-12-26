# First to pass: JSONL object filter in Node 22

![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)
![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/zichen1003/jsonl-object-filter-node/rank.svg)
![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/zichen1003/jsonl-object-filter-node/reward.svg)

Bounty: [make.fun bounty](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

Writes the lines of a JSON Lines file that are JSON objects (RFC 8259), unchanged byte for byte and in order, dropping every other line. Reads `/input/<id>.in`, writes `/output/<id>.out` (always written, empty when nothing passes).

A line ends at LF only (a CR is a byte of its line and is kept). Each candidate line is checked with `JSON.parse` and kept only when the value is a non-null, non-array object; the original bytes are written, never a re-serialization.

Run: `node main.ts`. Tests: `node test_main.js`.

make.fun bounty: https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7
