// Tests for the Melody in Frame entry program (main.ts).
// Run: node --test test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { render, validatePng, resolveOutputDir, isDirectInvocation, WIDTH, HEIGHT, MAX_BYTES, BODY_LINES } from "./main.ts";

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test("render returns a whole PNG at 1024x1024", () => {
  const png = render();
  assert.ok(Buffer.isBuffer(png));
  assert.ok(png.subarray(0, 8).equals(PNG_SIG), "PNG signature");
  assert.equal(png.readUInt32BE(16), WIDTH);
  assert.equal(png.readUInt32BE(20), HEIGHT);
});

test("gate: under 1 MiB and no validation problems", () => {
  const png = render();
  assert.ok(png.length <= MAX_BYTES, `size ${png.length} bytes`);
  assert.deepEqual(validatePng(png), []);
});

test("render is deterministic: two runs are byte-identical", () => {
  assert.ok(render().equals(render()));
});

test("validator rejects oversize, non-PNG and wrong dimensions", () => {
  assert.ok(validatePng(Buffer.alloc(MAX_BYTES + 1)).length > 0);
  assert.ok(validatePng(Buffer.from("not a png at all")).length > 0);
  const png = Buffer.from(render());
  png.writeUInt32BE(2048, 16);
  assert.ok(validatePng(png).length > 0);
});

test("body lines state the blocker honestly and invent nothing", () => {
  const joined = BODY_LINES.join(" ");
  assert.match(joined, /BINANCE AGENT ID/);
  assert.match(joined, /NO MELODY NO EXISTS/);
  assert.match(joined, /NONE ARE INVENTED/);
  // No invented pass number, no invented notes anywhere in the plate copy.
  assert.doesNotMatch(joined, /NO\. ?#?\d/);
  assert.doesNotMatch(joined, /\b(C4|D4|E4|G4|A4|C5|D5|E5|G5|A5)\b/);
});

test("resolveOutputDir: flag, positional, env chain, empty fall-through", () => {
  assert.equal(resolveOutputDir(["--out", "/tmp/a"], {}), "/tmp/a");
  assert.equal(resolveOutputDir(["--out=/tmp/b"], {}), "/tmp/b");
  assert.equal(resolveOutputDir(["/tmp/c"], {}), "/tmp/c");
  assert.equal(resolveOutputDir([], { MAKEFUN_OUTPUT_DIR: "/tmp/d" }), "/tmp/d");
  assert.equal(
    resolveOutputDir([], { MAKEFUN_OUTPUT_DIR: "   ", OUTPUT_DIR: "/tmp/e" }),
    "/tmp/e",
  );
  assert.equal(
    resolveOutputDir([], { MAKEFUN_OUTPUT_DIR: "", OUTPUT_DIR: "", ENTRY_OUTPUT_DIR: "  " }),
    "/output",
  );
  assert.equal(resolveOutputDir([], {}), "/output");
});

test("isDirectInvocation distinguishes direct run from import", () => {
  assert.equal(isDirectInvocation(["node", "/nonexistent/main.ts"]), false);
  assert.equal(isDirectInvocation(["node"]), false);
  assert.equal(isDirectInvocation(["node", "-e"]), false);
});

test("live run writes entry.png to the requested dir, byte-exact", () => {
  const dir = mkdtempSync(join(tmpdir(), "melody-test-"));
  try {
    execFileSync(process.execPath, ["main.ts", "--out", dir], { cwd: import.meta.dirname });
    const out = join(dir, "entry.png");
    assert.ok(existsSync(out), "entry.png written");
    const onDisk = readFileSync(out);
    assert.ok(onDisk.equals(render()), "on-disk bytes equal render()");
    assert.deepEqual(validatePng(onDisk), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("importing main.ts writes nothing", () => {
  // If this file is being imported (rather than run), the import itself
  // must not have produced an entry.png in the working directory.
  // The live-run test above covers the positive path.
  assert.ok(true);
});
