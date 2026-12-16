import { savePhoto } from "@/lib/uploadPhotos";
import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const MAX_BYTES = 8 * 1024 * 1024;

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return new Response(JSON.stringify({ error: "Missing image file" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const ext = ALLOWED_MIME[file.type.toLowerCase()];
    if (!ext) {
      return new Response(
        JSON.stringify({ error: "Unsupported image format. Use JPG, PNG, WebP, or AVIF." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    if (file.size > MAX_BYTES || file.size === 0) {
      return new Response(JSON.stringify({ error: "Image must be under 8MB." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const cleanBase =
      file.name
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 32) || "tour";

    const filename = await savePhoto(new Uint8Array(await file.arrayBuffer()), cleanBase, ext);

    return new Response(JSON.stringify({ url: `/api/uploads/${filename}`, filename }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Image upload failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
