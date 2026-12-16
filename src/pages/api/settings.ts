import type { APIRoute } from "astro";
import { getPublicSettings } from "@/lib/db";

export const GET: APIRoute = async () => {
  const settings = getPublicSettings();
  return new Response(JSON.stringify({ settings }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
