import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { createTour, getTourById } from "@/lib/db";

export const POST: APIRoute = async ({ params, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  const id = params.id || "";
  const sourceTour = getTourById(id);
  if (!sourceTour) {
    return new Response(JSON.stringify({ error: "Tour not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const clone = createTour({
    ...sourceTour,
    id: `tour-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    slug: `${sourceTour.slug}-copy-${Date.now().toString(36).slice(-4)}`,
    titleEn: `${sourceTour.titleEn} (Copy)`,
    titleKa: `${sourceTour.titleKa} (ასლი)`,
    featuredInPortal: false,
    status: "draft",
    source: "manual",
    novatourSessionId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  return new Response(JSON.stringify({ tour: clone }), {
    status: 201,
    headers: { "Content-Type": "application/json" },
  });
};
