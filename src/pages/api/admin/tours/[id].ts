import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { deleteTour, updateTour } from "@/lib/db";
import type { Tour } from "@/types/tour";

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  const id = params.id || "";
  try {
    const patch = (await request.json()) as Partial<Tour>;
    const updated = updateTour(id, patch);
    if (!updated) {
      return new Response(JSON.stringify({ error: "Tour not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ tour: updated }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Failed to update tour" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  const id = params.id || "";
  const ok = deleteTour(id);
  if (!ok) {
    return new Response(JSON.stringify({ error: "Tour not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }
  return new Response(JSON.stringify({ deleted: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
