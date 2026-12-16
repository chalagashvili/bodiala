import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { deleteLead, updateLead } from "@/lib/db";
import type { Lead } from "@/types/tour";

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  const id = params.id || "";
  try {
    const patch = (await request.json()) as Partial<Lead>;
    const updated = updateLead(id, patch);
    if (!updated) {
      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ lead: updated }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Failed to update lead" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  const id = params.id || "";
  const ok = deleteLead(id);
  return new Response(JSON.stringify({ deleted: ok }), {
    status: ok ? 200 : 404,
    headers: { "Content-Type": "application/json" },
  });
};
