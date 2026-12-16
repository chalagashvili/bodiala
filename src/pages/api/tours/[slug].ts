import type { APIRoute } from "astro";
import { getPublicTourBySlug } from "@/lib/db";

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug || "";
  const tour = getPublicTourBySlug(slug);
  if (!tour) {
    return new Response(JSON.stringify({ error: "Tour not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }
  return new Response(JSON.stringify({ tour }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
