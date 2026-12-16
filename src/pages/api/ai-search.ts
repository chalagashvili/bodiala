import type { APIRoute } from "astro";
import { z } from "zod";
import { getTours } from "@/lib/db";
import { runAiTourSearch } from "@/lib/aiSearch";

const BodySchema = z.object({
  query: z.string().min(1).max(400),
});

export const POST: APIRoute = async ({ request }) => {
  try {
    const json = await request.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Invalid query" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const tours = getTours({ includeDrafts: false });
    const result = await runAiTourSearch(parsed.data.query, tours);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "AI search failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
