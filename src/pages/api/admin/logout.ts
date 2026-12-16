import type { APIRoute } from "astro";
import { ADMIN_COOKIE_NAME } from "@/lib/auth";

export const POST: APIRoute = async ({ cookies }) => {
  cookies.delete(ADMIN_COOKIE_NAME, { path: "/" });
  return new Response(JSON.stringify({ authenticated: false }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
