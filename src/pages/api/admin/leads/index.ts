import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { getLeads } from "@/lib/db";

export const GET: APIRoute = async ({ cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  const leads = getLeads();
  return new Response(JSON.stringify({ leads }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
