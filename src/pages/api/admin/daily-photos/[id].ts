import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { deleteDailyPhoto } from "@/lib/db";

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  const ok = deleteDailyPhoto(params.id || "");
  return new Response(JSON.stringify({ deleted: ok }), {
    status: ok ? 200 : 404,
    headers: { "Content-Type": "application/json" },
  });
};
