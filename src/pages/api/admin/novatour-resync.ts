import { adjustedPrice } from "@/lib/priceBasis";
import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { getTourById, updateTour } from "@/lib/db";

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  try {
    const body = (await request.json()) as { tourId?: string };
    const tourId = String(body.tourId || "");
    const existing = getTourById(tourId);
    if (!existing) {
      return new Response(JSON.stringify({ error: "Tour not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (!existing.novatourSessionId) {
      return new Response(
        JSON.stringify({
          tour: existing,
          liveUpdated: false,
          message: "This tour is manual and not linked to a Novatour session.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    const sessionId = Number(existing.novatourSessionId);
    const headers = {
      "Content-Type": "application/json",
      Origin: "https://novatour.ge",
      Referer: "https://novatour.ge/",
      "User-Agent": "BodialaTravelStudio/1.0",
    };

    const res = await fetch("https://asp.novatour.ge/Novatour/GetPrices", {
      method: "POST",
      headers,
      body: JSON.stringify({ Language: "ka", SessionId: sessionId, Page: 1 }),
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({
          tour: existing,
          liveUpdated: false,
          message: `Novatour returned HTTP ${res.status}; keeping current saved pricing.`,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    const data = (await res.json()) as { Prices?: Array<Record<string, unknown>> };
    const rows = data.Prices || [];
    if (rows.length === 0) {
      return new Response(
        JSON.stringify({
          tour: existing,
          liveUpdated: false,
          message: "Novatour session expired (0 active rows); import a fresh Novatour link to refresh.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    // An unrelated first result must never overwrite a different hotel's price.
    const normalize = (value: string) =>
      value
        .replace(/\s*\d★.*$/, "")
        .toLowerCase()
        .trim();
    const hotel = normalize(existing.multiCityStops[0]?.hotelName || existing.titleEn);
    const matches = rows.filter((row) => hotel && normalize(String(row.HotelName || "")) === hotel);
    const matched = matches.length === 1 ? matches[0] : undefined;
    const newNetGel = Math.round(Number(matched?.Price));
    if (!matched || !Number.isFinite(newNetGel) || newNetGel <= 0) {
      return Response.json({
        tour: existing,
        liveUpdated: false,
        message: "შესაბამისი შეთავაზება ვერ დადგინდა. ფასი არ შეცვლილა.",
      });
    }
    const updated = updateTour(existing.id, {
      ...adjustedPrice(existing, existing.markupGel, newNetGel),
      seatsLeft: Number(matched.OutboundFreeSpace ?? existing.seatsLeft ?? 8),
    });

    return Response.json({ tour: updated ?? existing, liveUpdated: !!updated, message: "ფასი განახლდა." });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Failed to re-sync Novatour session",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};
