import type { APIRoute } from "astro";
import { getAdminSession } from "@/lib/auth";

export const GET: APIRoute = async ({ cookies }) => {
  const session = getAdminSession(cookies);
  return new Response(
    JSON.stringify({ authenticated: Boolean(session), email: session?.email ?? null }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
};
