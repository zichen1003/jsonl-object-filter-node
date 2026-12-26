const fs = require("fs"), os = require("os"), path = require("path");
const { execFileSync } = require("child_process");
function run(input) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jsonl-"));
  const inD = path.join(dir, "in"), outD = path.join(dir, "out");
  fs.mkdirSync(inD); fs.writeFileSync(path.join(inD, "t.in"), input);
  execFileSync("node", [path.join(__dirname, "main.ts")],
    { env: { ...process.env, INPUT_DIR: inD, OUTPUT_DIR: outD } });
  return fs.readFileSync(path.join(outD, "t.out"));
}
const eq = (a, b, msg) => { if (!a.equals(b)) throw new Error(msg + ": got " + JSON.stringify(a.toString())); };
eq(run(Buffer.from("")), Buffer.from(""), "empty file");
eq(run(Buffer.from("\n\n  \n")), Buffer.from(""), "blank lines");
eq(run(Buffer.from('{"a":1}\n[1,2]\n"x"\n42\ntrue\nnull\n{bad}\n{}\n')),
   Buffer.from('{"a":1}\n{}\n'), "basic filter");
eq(run(Buffer.from('  {"a": 1} \t\r\n{"b":2}')), Buffer.from('  {"a": 1} \t\r\n{"b":2}\n'), "ws/CR kept, last line no LF");
eq(run(Buffer.from('{"a":1}{"b":2}\n{"a":01}\n{"a":1,}\n{\'a\':1}\n{"a":1} // x\n{"a":1}\n')),
   Buffer.from('{"a":1}\n'), "malformed dropped");
eq(run(Buffer.from('{"a":1,"a":2}\n{"__proto__":1}\n{"":1}\n{"a":"\\ud800"}\n{"a":1e400}\n')),
   Buffer.from('{"a":1,"a":2}\n{"__proto__":1}\n{"":1}\n{"a":"\\ud800"}\n{"a":1e400}\n'), "dup keys/proto/escapes");
eq(run(Buffer.from('{"a":"x\ty"}\n{"a":2}\n')), Buffer.from('{"a":2}\n'), "raw tab in string malformed");
const deep = '{"a":'.repeat(500) + "1" + "}".repeat(500) + "\n";
eq(run(Buffer.from(deep)), Buffer.from(deep), "deep nesting");
console.log("all tests ok");
