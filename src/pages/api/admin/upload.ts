import fs from "node:fs";
import path from "node:path";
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
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (file.size > MAX_BYTES || file.size === 0) {
      return new Response(JSON.stringify({ error: "Image must be under 8MB." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const uploadDir = path.resolve(process.cwd(), "data", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const cleanBase = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "tour";

    const filename = `${Date.now().toString(36)}-${cleanBase}.${ext}`;
    const targetPath = path.join(uploadDir, filename);
    const bytes = new Uint8Array(await file.arrayBuffer());
    fs.writeFileSync(targetPath, bytes);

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
