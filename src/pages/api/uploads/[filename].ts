import fs from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

export const GET: APIRoute = async ({ params }) => {
  const rawName = params.filename || "";
  const safeName = path.basename(rawName);
  if (!/^[a-z0-9._-]+$/i.test(safeName)) {
    return new Response("Not found", { status: 404 });
  }

  const ext = path.extname(safeName).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return new Response("Not found", { status: 404 });
  }

  const filePath = path.resolve(process.cwd(), "data", "uploads", safeName);
  if (!fs.existsSync(filePath)) {
    return new Response("Not found", { status: 404 });
  }

  const buf = fs.readFileSync(filePath);
  return new Response(buf, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
