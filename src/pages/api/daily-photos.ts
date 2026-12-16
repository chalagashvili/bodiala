import type { APIRoute } from "astro";
import { getDailyPhotos } from "@/lib/db";

export const GET: APIRoute = async () => {
  const photos = getDailyPhotos();
  return new Response(JSON.stringify({ photos }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
