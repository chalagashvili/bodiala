import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { deleteLead, updateLead } from "@/lib/db";
import { z } from "zod";
import { appendMessage } from "@/lib/conversation";
const changes = z.strictObject({
  status: z.enum(["new", "contacted", "confirmed", "archived"]).optional(),
  operatorNotes: z.string().max(4000).optional(),
  starred: z.boolean().optional(),
  read: z.boolean().optional(),
});

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  const id = params.id || "";
  try {
    const { read, ...patch } = changes.parse(await request.json());
    const updated = updateLead(id, {
      ...patch,
      ...(read === undefined ? {} : { readAt: read ? new Date().toISOString() : null }),
    });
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

export const POST: APIRoute = async ({ params, cookies, request }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  const input = z
    .strictObject({ text: z.string().trim().min(1).max(1000) })
    .safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Invalid reply" }, { status: 400 });
  const lead = appendMessage(params.id || "", "agency", input.data.text);
  return lead ? Response.json({ lead }) : Response.json({ error: "Chat not found" }, { status: 404 });
};
