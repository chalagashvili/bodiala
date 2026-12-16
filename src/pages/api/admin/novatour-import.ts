import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { createTour } from "@/lib/db";
import { importNovatourSession } from "@/lib/novatour";
import type { Tour } from "@/types/tour";

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  try {
    const body = (await request.json()) as {
      url?: string;
      markupGel?: number;
      markupMode?: "flat" | "percent";
      oldPriceDiscountPct?: number;
      autoFeatureInPortal?: boolean;
      isFlashDeal?: boolean;
      publishNow?: boolean;
      selectedIndices?: number[];
    };
    const url = String(body.url || "").trim();
    if (!url) {
      return new Response(JSON.stringify({ error: "Novatour research URL is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const previews = await importNovatourSession({
      url,
      markupGel: Number(body.markupGel ?? 350),
      markupMode: body.markupMode === "percent" ? "percent" : "flat",
      oldPriceDiscountPct: Number(body.oldPriceDiscountPct ?? 0),
      autoFeatureInPortal: Boolean(body.autoFeatureInPortal),
      isFlashDeal: Boolean(body.isFlashDeal),
    });

    if (body.publishNow && previews.length > 0) {
      const indices =
        Array.isArray(body.selectedIndices) && body.selectedIndices.length > 0
          ? body.selectedIndices.filter((i) => i >= 0 && i < previews.length)
          : [0];
      const savedTours: Tour[] = [];
      for (const idx of indices) {
        const created = createTour({
          ...previews[idx].tourDraft,
          id: `tour-nova-${previews[idx].sessionId}-${Date.now().toString(36)}-${idx}`,
        });
        savedTours.push(created);
      }
      return new Response(
        JSON.stringify({ previews, saved: savedTours[0], savedTours }),
        {
          status: 201,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    return new Response(JSON.stringify({ previews }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Novatour import failed",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }
};
