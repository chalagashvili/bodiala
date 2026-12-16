import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { uploadWidths } from "./photos";

const root = resolve("data", "uploads");
const variant = (file: string, width: number) => resolve(root, "sizes", `${file}.${width}.webp`);

export async function savePhoto(bytes: Uint8Array, base: string, ext: string) {
  const file = `${randomUUID()}-${base}.${ext}`;
  const photo = sharp(bytes, { limitInputPixels: 50_000_000 }).rotate();
  const { format } = await photo.metadata();
  if (!["png", "webp", "jpeg", "heif"].includes(format)) throw Error("Unsupported image");
  const output = await Promise.all(
    uploadWidths.map((width) =>
      photo.clone().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(),
    ),
  );
  await mkdir(resolve(root, "sizes"), { recursive: true });
  await Promise.all(output.map((data, i) => writeFile(variant(file, uploadWidths[i]), data)));
  // The original remains available for full-resolution social exports.
  await writeFile(resolve(root, file), bytes);
  return file;
}

export async function readPhoto(file: string, width: number, type: string) {
  if (uploadWidths.some((w) => w === width)) {
    try {
      return { buf: await readFile(variant(file, width)), type: "image/webp" };
    } catch {
      // Photos uploaded before responsive variants were introduced still have their original.
    }
  }
  return { buf: await readFile(resolve(root, file)), type };
}
