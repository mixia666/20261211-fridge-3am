// The Fridge at 3 A.M. — make.fun "One Image" entry.
//
// The picture is entry.png beside this file: one frame of the inside of a
// fridge at 3 a.m., where the food is living its secret night life. The
// leftovers hold a meeting on the middle shelf, the milk carton stands
// guard in a little helmet, the chocolate cake (one slice already gone)
// pretends to be asleep under a blanket, and two pickle jars play cards
// at a tiny table below. Warm fridge-bulb glow against the dark blue
// night, so the joke reads at thumbnail size with no words at all.
//
// This program writes that one image to /output/entry.png. Outside the
// grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The gate refuses a picture over 1 MiB or over 1024x1024 pixels; this
// program copies entry.png either way but reports on stderr every gate
// limit it is past, so a local run shows problems before submission.

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1_048_576;
const MAX_WIDTH = 1024;
const MAX_HEIGHT = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

const problems = gateProblems(source);
if (problems.length > 0) {
  for (const line of problems) console.error(line);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Verify the copy: same byte count as the source, and still a readable PNG.
const written = statSync(target).size;
const original = statSync(source).size;
if (written !== original) {
  console.error(`main.ts: wrote ${written} bytes but entry.png has ${original}; copy is incomplete`);
  process.exit(1);
}
const dims = pngSize(readFileSync(target));
console.log(
  `wrote ${target} (${written.toLocaleString('en-US')} bytes, ${dims!.width}x${dims!.height} px)`,
);

/** Every gate limit the picture at `file` is past, one line each. */
function gateProblems(file: string): string[] {
  const found: string[] = [];
  const bytes = statSync(file).size;
  if (bytes > MAX_BYTES) {
    found.push(
      `picture cap: entry.png is ${bytes.toLocaleString('en-US')} bytes (max ${MAX_BYTES.toLocaleString('en-US')})`,
    );
  }
  const size = pngSize(readFileSync(file));
  if (size === null) {
    found.push('picture: entry.png is not a PNG whose size can be read from its IHDR chunk');
  } else if (size.width > MAX_WIDTH || size.height > MAX_HEIGHT) {
    found.push(
      `picture cap: entry.png is ${size.width}x${size.height} pixels (max ${MAX_WIDTH}x${MAX_HEIGHT})`,
    );
  }
  if (found.length === 0) return [];
  const facts =
    size === null
      ? `${bytes.toLocaleString('en-US')} bytes`
      : `${bytes.toLocaleString('en-US')} bytes, ${size.width}x${size.height} pixels`;
  return [
    `main.ts: copied entry.png (${facts}), but the gate refuses it (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
  ];
}

/** Width and height from a PNG's IHDR chunk, or null when not a PNG. */
function pngSize(head: Buffer): { width: number; height: number } | null {
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (head.length < 24 || !pngMagic.every((v, i) => head[i] === v)) return null;
  if (head.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}
