import { readPhoto } from "@/lib/uploadPhotos";
import path from "node:path";
import type { APIRoute } from "astro";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

export const GET: APIRoute = async ({ params, url }) => {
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

  const photo = await readPhoto(safeName, Number(url.searchParams.get("w")), contentType).catch(() => null);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo.buf), {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
