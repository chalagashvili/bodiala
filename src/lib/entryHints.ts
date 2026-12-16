import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const file = resolve("dist/client/_astro/island-hints.json");
export const entryHints: Record<string, string[]> =
  import.meta.env.PROD && existsSync(file) ? JSON.parse(readFileSync(file, "utf-8")) : {};
