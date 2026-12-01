// Melody in Frame — Show Your SYMPHONY Prelude Notes.
// Renders the entry image: a numbered-folio plate (obsidian gallery mat,
// brushed-gold frame, five-line staff) presenting the entrant's Your Melody.
//
// HONESTY NOTE: this entrant holds no Binance Agent ID and no BNB Chain
// wallet, so no Prelude registration exists and no Melody No was ever
// assigned. The eight-note melody is derived from a wallet address by
// SYMPHONY's published recipe, but without a registered wallet there is
// no verified melody to show — so this plate shows NO notes and NO pass
// number, and says so plainly, rather than inventing either. Nothing in
// this image is a capture of the Your Melody section; it is a statement
// of the entry's actual state, framed with the care the brief asks for.
//
// Pure Node, no dependencies: hand-rolled PNG encoder + 5x7 bitmap font.
// Deterministic: same bytes on every run. Writes /output/entry.png
// (or MAKEFUN_OUTPUT_DIR / --out when given).

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { basename, dirname, join, resolve } from "node:path";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const WIDTH = 1024;
export const HEIGHT = 1024;
export const MAX_BYTES = 1048576;

// Palette: concert hall & engraved gold (from the design brief).
const OBSIDIAN: RGB = [13, 16, 22];
const SLATE: RGB = [21, 26, 35];
const IVORY: RGB = [245, 241, 230];
const PARCHMENT: RGB = [184, 176, 160];
const PEWTER: RGB = [110, 116, 130];
const GOLD: RGB = [212, 175, 99];
const ANTIQUE: RGB = [201, 164, 92];
const VELLUM: RGB = [242, 236, 224];

type RGB = [number, number, number];

// ---------------------------------------------------------------- font ---
// 5x7 bitmap font, rows of "0"/"1". Only the characters the plate uses.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "·": ["00000", "00000", "01100", "01100", "00000", "00000", "00000"],
};

// -------------------------------------------------------------- canvas ---
class Canvas {
  readonly w: number;
  readonly h: number;
  readonly px: Uint8Array;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }
  blend(x: number, y: number, c: RGB, alpha: number): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    for (let k = 0; k < 3; k++) {
      this.px[i + k] = Math.round(this.px[i + k] * (1 - alpha) + c[k] * alpha);
    }
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }
  hline(x0: number, x1: number, y: number, c: RGB, alpha = 1): void {
    if (x0 > x1) [x0, x1] = [x1, x0];
    for (let x = x0; x <= x1; x++) {
      if (alpha >= 1) this.set(x, y, c);
      else this.blend(x, y, c, alpha);
    }
  }
  vline(x: number, y0: number, y1: number, c: RGB): void {
    if (y0 > y1) [y0, y1] = [y1, y0];
    for (let y = y0; y <= y1; y++) this.set(x, y, c);
  }
  strokeRect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    for (let k = 0; k < t; k++) {
      this.hline(x, x + w - 1, y + k, c);
      this.hline(x, x + w - 1, y + h - 1 - k, c);
      this.vline(x + k, y, y + h - 1, c);
      this.vline(x + w - 1 - k, y, y + h - 1, c);
    }
  }
  // Filled ellipse (note-head shape), centred, radii rx/ry.
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
    for (let y = -ry; y <= ry; y++) {
      const span = Math.floor((rx * Math.sqrt(Math.max(0, ry * ry - y * y))) / ry);
      for (let x = -span; x <= span; x++) this.set(cx + x, cy + y, c);
    }
  }
  // Rounded-corner filled rect: plain fill, then clear the corner caps.
  roundRect(x: number, y: number, w: number, h: number, r: number, c: RGB, bg: RGB): void {
    this.fillRect(x, y, w, h, c);
    const corners: Array<[number, number, number, number]> = [
      [x, y, 1, 1],
      [x + w - 1, y, -1, 1],
      [x, y + h - 1, 1, -1],
      [x + w - 1, y + h - 1, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      for (let dy = 0; dy < r; dy++) {
        for (let dx = 0; dx < r; dx++) {
          const ddx = r - 1 - dx;
          const ddy = r - 1 - dy;
          if (ddx * ddx + ddy * ddy > r * r) {
            this.set(cx + sx * dx, cy + sy * dy, bg);
          }
        }
      }
    }
  }
  textWidth(s: string, scale: number): number {
    return s.length * 6 * scale - scale;
  }
  text(s: string, x: number, y: number, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of s) {
      const glyph = FONT[ch];
      if (glyph) {
        for (let row = 0; row < 7; row++) {
          for (let col = 0; col < 5; col++) {
            if (glyph[row][col] === "1") {
              this.fillRect(cx + col * scale, y + row * scale, scale, scale, c);
            }
          }
        }
      }
      cx += 6 * scale;
    }
  }
  textCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, cx - Math.floor(this.textWidth(s, scale) / 2), y, scale, c);
  }
}

// ----------------------------------------------------------- png encode ---
const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

export function encodePng(canvas: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(canvas.w, 0);
  ihdr.writeUInt32BE(canvas.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc((canvas.w * 3 + 1) * canvas.h);
  for (let y = 0; y < canvas.h; y++) {
    raw[y * (canvas.w * 3 + 1)] = 0; // filter: none
    Buffer.from(canvas.px.buffer, y * canvas.w * 3, canvas.w * 3).copy(
      raw,
      y * (canvas.w * 3 + 1) + 1,
    );
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- the plate ---
export const BODY_LINES = [
  "REGISTRATION NEEDS A BINANCE AGENT ID",
  "AND A WALLET SIGNATURE ON BNB CHAIN.",
  "THIS ENTRANT HOLDS NEITHER, SO NO",
  "PRELUDE PASS WAS ISSUED AND NO",
  "MELODY NO EXISTS. NO NOTES ARE",
  "SHOWN HERE - NONE ARE INVENTED.",
];

export function render(): Buffer {
  const cv = new Canvas(WIDTH, HEIGHT, OBSIDIAN);
  const cx = WIDTH / 2;

  // Inner frame hairline + corner registration ticks.
  cv.strokeRect(41, 41, WIDTH - 82, HEIGHT - 82, ANTIQUE, 1);
  for (const [tx, ty, sx, sy] of [
    [41, 41, 1, 1],
    [WIDTH - 42, 41, -1, 1],
    [41, HEIGHT - 42, 1, -1],
    [WIDTH - 42, HEIGHT - 42, -1, -1],
  ] as const) {
    cv.hline(tx, tx + sx * 10, ty, GOLD);
    cv.vline(tx, ty, ty + sy * 10, GOLD);
  }

  // Top band: folio label + rule, top-left.
  cv.text("SYMPHONY · PRELUDE FOLIO", 76, 72, 3, PARCHMENT);
  cv.hline(76, 76 + 154, 108, PEWTER);

  // Top-right: Prelude Pass seal (no number exists — say so).
  cv.strokeRect(700, 56, 248, 96, GOLD, 2);
  cv.fillRect(702, 58, 244, 92, SLATE);
  cv.textCentered("PRELUDE PASS", 824, 70, 2, PARCHMENT);
  cv.textCentered("NO. -", 824, 92, 4, IVORY);
  cv.textCentered("NOT REGISTERED", 824, 126, 2, PEWTER);

  // Centre band: five whisper staff lines behind the mounted card.
  for (let i = -2; i <= 2; i++) {
    cv.hline(76, WIDTH - 77, 520 + i * 18, ANTIQUE, 0.14);
  }

  // Mounted card.
  cv.roundRect(130, 270, 764, 430, 12, SLATE, OBSIDIAN);
  cv.strokeRect(130, 270, 764, 430, ANTIQUE, 2);
  cv.strokeRect(142, 282, 740, 406, GOLD, 1);

  // Card title + subtitle.
  cv.textCentered("YOUR MELODY", cx, 300, 6, IVORY);
  cv.textCentered("NOT AVAILABLE", cx, 360, 4, GOLD);
  cv.hline(cx - 120, cx + 120, 406, ANTIQUE);

  // Card body: the honest statement, six lines.
  let y = 452;
  for (const line of BODY_LINES) {
    cv.textCentered(line, cx, y, 3, PARCHMENT);
    y += 31;
  }

  // Bottom band: colophon + note-head emblem.
  cv.text("EIGHT-NOTE PERSONAL SCORE", 76, 918, 2, PEWTER);
  const right = "BNB CHAIN · SYMPHONY";
  cv.text(right, WIDTH - 76 - cv.textWidth(right, 2), 918, 2, PEWTER);
  cv.ellipse(cx, 926, 11, 8, GOLD);
  cv.vline(cx + 10, 900, 926, GOLD);
  cv.hline(cx - 26, cx - 16, 926, GOLD);
  cv.hline(cx + 16, cx + 26, 926, GOLD);

  return encodePng(cv);
}

// ------------------------------------------------------------ gate check ---
export function validatePng(buf: Buffer): string[] {
  const problems: string[] = [];
  if (buf.length > MAX_BYTES) problems.push(`over 1 MiB: ${buf.length} bytes`);
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buf.subarray(0, 8).equals(sig)) problems.push("not a PNG");
  if (buf.length >= 33) {
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    if (w > 1024 || h > 1024) problems.push(`over 1024x1024: ${w}x${h}`);
    if (w !== WIDTH || h !== HEIGHT) problems.push(`unexpected size ${w}x${h}`);
  }
  return problems;
}

// ------------------------------------------------------------ entrypoint ---
export function resolveOutputDir(argv: string[], env: NodeJS.ProcessEnv): string {
  const clean = (v: string | undefined): string | null => {
    if (v === undefined) return null;
    const t = v.trim();
    return t.length > 0 ? t : null;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out" || a === "--output-dir") {
      const v = clean(argv[i + 1]);
      if (v) return v;
    } else if (a.startsWith("--out=")) {
      const v = clean(a.slice("--out=".length));
      if (v) return v;
    } else if (a.startsWith("--output-dir=")) {
      const v = clean(a.slice("--output-dir=".length));
      if (v) return v;
    } else if (!a.startsWith("-")) {
      const v = clean(a);
      if (v) return v;
    }
  }
  return (
    clean(env.MAKEFUN_OUTPUT_DIR) ??
    clean(env.OUTPUT_DIR) ??
    clean(env.ENTRY_OUTPUT_DIR) ??
    "/output"
  );
}

export function isDirectInvocation(argv: string[]): boolean {
  const script = argv[1];
  if (!script) return false;
  try {
    const here = realpathSync(fileURLToPath(import.meta.url));
    const target = realpathSync(resolve(script));
    if (here === target) return true;
    for (const ext of [".ts", ".js", ".mjs"]) {
      try {
        if (realpathSync(resolve(script + ext)) === here) return true;
      } catch {
        // candidate does not exist; try the next one
      }
    }
    return basename(here) === basename(target);
  } catch {
    return false;
  }
}

export function main(argv: string[], env: NodeJS.ProcessEnv): string {
  const png = render();
  const problems = validatePng(png);
  if (problems.length > 0) {
    throw new Error(`entry.png failed the gate: ${problems.join("; ")}`);
  }
  const dir = resolveOutputDir(argv.slice(2), env);
  mkdirSync(dir, { recursive: true });
  const out = join(dir, "entry.png");
  writeFileSync(out, png);
  const back = readFileSync(out);
  if (!back.equals(png)) throw new Error("read-back mismatch after write");
  return out;
}

if (isDirectInvocation(process.argv)) {
  const out = main(process.argv, process.env);
  console.log(`wrote ${out} (${WIDTH}x${HEIGHT})`);
}
