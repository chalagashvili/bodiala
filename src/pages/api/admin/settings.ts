import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { getSettings, updateSettings } from "@/lib/db";
import type { AgencySettings } from "@/types/tour";

export const GET: APIRoute = async ({ cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  return new Response(JSON.stringify({ settings: getSettings() }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  try {
    const patch = (await request.json()) as Partial<AgencySettings>;
    const updated = updateSettings(patch);
    return new Response(JSON.stringify({ settings: updated }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Failed to save settings" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
};
