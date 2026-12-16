import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile, access } from "node:fs/promises";
import sharp from "sharp";

// Build every size once, before publication. Never spend encoding time on a visitor's request.
const out = "public/_photos";
await mkdir(out, { recursive: true });
await mkdir("src/generated", { recursive: true });
// Browsers can request an external favicon only after the rest of the page has loaded.
const icon = await sharp("public/images/bodiala-logo.png").resize(48, 48).png({ palette: true }).toBuffer();
await writeFile("src/generated/favicon.json", JSON.stringify({ url: "data:image/png;base64," + icon.toString("base64") }));
const photos = {};
const widths = [160, 320, 480, 640, 800, 960, 1152, 1600];
const settings = { avif: { quality: 52, effort: 4 }, webp: { quality: 78, effort: 4 } };
const inputs = (await readdir("public/images", { recursive: true }))
  .filter((s) => /\.(jpe?g|webp|avif)$/i.test(s))
  .sort();
const tasks = [];
for (const file of inputs) {
  const src = "/images/" + file;
  const bytes = await readFile("public" + src);
  const { width, height } = await sharp(bytes).metadata();
  const id = createHash("sha256").update(bytes).update(JSON.stringify(settings)).digest("hex").slice(0, 12);
  const max = Math.min(width, 1600);
  const sizes = [...widths.filter((w) => w < max * 0.92), max];
  const webp = sizes.filter((w) => w === 160 || w === 480 || w === 800 || w === max);
  photos[src] = { id, width, height, sizes, webp };
  for (const format of ["avif", "webp"]) {
    for (const w of format === "avif" ? sizes : webp) {
      tasks.push(async () => {
        const dest = `${out}/${id}-${w}.${format}`;
        if (
          await access(dest).then(
            () => true,
            () => false,
          )
        )
          return;
        await sharp(bytes)
          .rotate()
          .resize({ width: w, withoutEnlargement: true })
          [format](settings[format])
          .toFile(dest);
      });
    }
  }
}
async function encode() {
  while (tasks.length) await tasks.shift()();
}
await Promise.all([encode(), encode(), encode()]);
await writeFile("src/generated/photos.json", JSON.stringify(photos) + "\n");
console.log("Responsive photos ready:", inputs.length);
