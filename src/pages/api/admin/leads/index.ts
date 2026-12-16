import { createHash } from "node:crypto";
import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { getLeads } from "@/lib/db";

export const GET: APIRoute = async ({ cookies, request }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  const leads = getLeads();
  const body = JSON.stringify({ leads });
  const etag = '"' + createHash("sha256").update(body).digest("hex") + '"';
  const headers = { "Content-Type": "application/json", "Cache-Control": "private, no-store", ETag: etag };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  return new Response(body, { headers });
};
