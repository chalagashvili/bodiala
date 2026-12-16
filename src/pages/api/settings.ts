import type { APIRoute } from "astro";
import { getSettings } from "@/lib/db";

export const GET: APIRoute = async () => {
  const settings = getSettings();
  return new Response(JSON.stringify({ settings }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
