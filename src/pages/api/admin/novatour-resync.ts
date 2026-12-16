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
        { status: 200, headers: { "Content-Type": "application/json" } }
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
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    const data = (await res.json()) as { Prices?: Array<Record<string, unknown>> };
    const rows = data.Prices || [];
    if (rows.length === 0) {
      return new Response(
        JSON.stringify({
          tour: existing,
          liveUpdated: false,
          message:
            "Novatour session expired (0 active rows); import a fresh Novatour link to refresh.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    // Match by hotel name fragment or fall back to first row
    const baseName = existing.titleEn.replace(/\s*\d★.*$/, "").toLowerCase();
    const matched =
      rows.find((r) => String(r.HotelName || "").toLowerCase().includes(baseName)) ||
      rows[0];

    const newNetGel = Math.round(Number(matched.Price || existing.baseOperatorPriceGel));
    const pairTotal = newNetGel + existing.markupGel;
    const perPerson = Math.round(pairTotal / 2);

    const updated = updateTour(existing.id, {
      baseOperatorPriceGel: newNetGel,
      pricePerPersonGel: perPerson,
      seatsLeft: Number(matched.OutboundFreeSpace ?? existing.seatsLeft ?? 8),
      groupPricing: {
        solo: Math.round(perPerson * 1.35),
        pair: pairTotal,
        friends4: pairTotal * 2,
        family2plus2: pairTotal * 2,
      },
    });

    return new Response(
      JSON.stringify({
        tour: updated ?? existing,
        liveUpdated: true,
        message: `Live Novatour fare synced: Net ${newNetGel.toLocaleString()}₾ + ${existing.markupGel}₾ markup → ${perPerson.toLocaleString()}₾/person`,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Failed to re-sync Novatour session",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};
