// news-image-20261129: "Sum up 29 November's world news in one image."
//
// The picture of the day is a newspaper front page (1024x1024, JPEG bytes
// under the entry.png name) bundled beside this file. It sums up Sunday
// 29 November 2026 in five panels:
//
//   1. Spain: voters go to the polls in a snap general election, 38.7
//      million choosing 350 Congress seats, with the conservative
//      People's Party ahead in the polls.
//   2. Taiwan: the opposition KMT wins the local elections and the
//      referendum to restart nuclear power passes with 62% yes.
//   3. Strait of Hormuz: two more tankers explode after hitting mines
//      near Khasab, days after other shipping attacks in the Gulf.
//   4. Myanmar: three days of military airstrikes kill about 60 people,
//      including 21 at a wedding venue in Moe Bye.
//   5. Britain: the Pensions Department confirms a deliberate
//      cyberattack caused an outage, while payments continued.
//
// This program is only the courier. The grader runs it in a sandbox with
// no network and reads only /output/entry.png, so the whole job here is a
// faithful copy of the bundled image into the output directory. Copying
// instead of re-drawing keeps the graded run free of any image
// dependency: Node's standard library is all it needs.
//
// The source path is anchored to this file's own location through
// import.meta.url. A bare relative path like "entry.png" would resolve
// against the process working directory, and the grader starts
// `node /bot/main.ts` from a different directory, so that form fails
// with ENOENT (the 25 November lesson). The URL form works from any cwd.
//
// Locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

// Runs with no network and no dependencies: Node's standard library only.
// The image is drawn once, ahead of time, and bundled with the program.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUTPUT_NAME = "entry.png";
const MAX_BYTES = 1048576;

// entry.png lives beside main.ts in the repository. The URL form keeps the
// lookup anchored to this file whatever directory the grader starts from.
const source = new URL(`./${OUTPUT_NAME}`, import.meta.url);
if (!existsSync(source)) {
  throw new Error("entry.png is missing beside main.ts; nothing to submit");
}

// The grader writes to /output; local runs override it through the env var,
// which keeps the same program usable both in the sandbox and on a laptop.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
const target = join(outputDir, OUTPUT_NAME);

const bytes = readFileSync(source);
// The gate tells PNG from JPEG by first bytes; refuse anything else
// rather than handing the judge a file it cannot read.
const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
if (!isPng && !isJpeg) {
  throw new Error("entry.png is neither PNG nor JPEG by its first bytes");
}
if (bytes.length > MAX_BYTES) {
  throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
}
// The gate also caps the picture at 1024 by 1024 pixels; read the size
// out of the header so a bad bundle fails loudly here instead of at the
// gate. PNG carries it in IHDR, JPEG in its first frame marker (SOF0/2).
const [width, height] = imageSize(bytes);
if (width > 1024 || height > 1024) {
  throw new Error(`entry.png is ${width}x${height}, over the 1024x1024 cap`);
}
writeFileSync(target, bytes);

function imageSize(b: Buffer): [number, number] {
  if (b[0] === 0x89) {
    return [b.readUInt32BE(16), b.readUInt32BE(20)];
  }
  let off = 2;
  while (off + 9 < b.length) {
    if (b[off] !== 0xff) throw new Error("entry.png JPEG markers are corrupt");
    const marker = b[off + 1];
    const len = b.readUInt16BE(off + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return [b.readUInt16BE(off + 7), b.readUInt16BE(off + 5)];
    }
    off += 2 + len;
  }
  throw new Error("entry.png JPEG has no frame marker");
}

const { size } = statSync(target);
console.log(`entry.png written to ${target} (${size} of ${MAX_BYTES} bytes)`);
