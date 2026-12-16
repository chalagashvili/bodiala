import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { createTour, getTours } from "@/lib/db";
import type { Tour } from "@/types/tour";

export const GET: APIRoute = async ({ cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  const tours = getTours({ includeDrafts: true });
  return new Response(JSON.stringify({ tours }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  try {
    const body = (await request.json()) as Partial<Tour>;
    if (!body.titleEn && !body.titleKa) {
      return new Response(JSON.stringify({ error: "Tour title is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const titleEn = body.titleEn || body.titleKa || "New Bodiala Tour";
    const slug =
      body.slug ||
      titleEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      `tour-${Date.now().toString(36)}`;

    const basePrice = Number(body.baseOperatorPriceGel ?? 1000);
    const markup = Number(body.markupGel ?? 250);
    const perPerson = Number(body.pricePerPersonGel ?? basePrice + markup);

    const newTour: Tour = {
      id: body.id || `tour-${Date.now().toString(36)}`,
      slug,
      titleEn,
      titleKa: body.titleKa || titleEn,
      subtitleEn: body.subtitleEn || "Curated Bodiala Package",
      subtitleKa: body.subtitleKa || "ბოდიალას სპეციალური შეთავაზება",
      descriptionEn: body.descriptionEn || "",
      descriptionKa: body.descriptionKa || "",
      category: body.category || "euro-city-break",
      countryEn: body.countryEn || body.countryKa || "",
      countryKa: body.countryKa || body.countryEn || "",
      destinationCityEn: body.destinationCityEn || body.destinationCityKa || "",
      destinationCityKa: body.destinationCityKa || body.destinationCityEn || "",
      lat: Number(body.lat ?? 0),
      lng: Number(body.lng ?? 0),
      departureAirports: body.departureAirports?.length ? body.departureAirports : ["KUT"],
      days: Number(body.days ?? 4),
      nights: Number(body.nights ?? 3),
      mealPlan: body.mealPlan || "RO",
      hotelStars: Number(body.hotelStars ?? 4),
      bookingRating: Number(body.bookingRating ?? 8.8),
      bookingReviewCount: Number(body.bookingReviewCount ?? 420),
      bookingUrl: body.bookingUrl || "https://www.booking.com",
      baseOperatorPriceGel: basePrice,
      markupGel: markup,
      pricePerPersonGel: perPerson,
      oldPriceGel: body.oldPriceGel ?? null,
      groupPricing: body.groupPricing || {
        solo: Math.round(perPerson * 1.38),
        pair: perPerson * 2,
        friends4: perPerson * 4,
        family2plus2: perPerson * 4,
      },
      monthlyPrices: body.monthlyPrices || [],
      hotelTiers: body.hotelTiers || [],
      multiCityStops: body.multiCityStops || [],
      flightInfo: body.flightInfo || {
        airline: "Wizz Air",
        direct: true,
        outboundRoute: "KUT → DEST",
        outboundTime: "07:00 → 09:30",
        returnTime: "10:15 → 16:00",
        checkedKg: 0,
        carryOnKg: 10,
        handbagKg: 0,
      },
      inclusionsEn: body.inclusionsEn || ["Round-trip flights", "Hotel stay", "Insurance"],
      inclusionsKa: body.inclusionsKa || ["ავიაბილეთები", "სასტუმრო", "სამოგზაურო დაზღვევა"],
      exclusionsEn: body.exclusionsEn || ["City tourist tax"],
      exclusionsKa: body.exclusionsKa || ["ტურისტული მოსაკრებელი"],
      images: body.images?.length ? body.images : ["/images/tours/positano-arch.jpg"],
      tags: body.tags || [],
      flags: body.flags || {
        isFourFriendsDeal: false,
        isAdultsOnly: false,
        isFamilySpecial: false,
        isFlashDeal: false,
        transferIncluded: true,
        insuranceIncluded: true,
        parkTicketIncluded: false,
        isMultiCity: false,
      },
      seatsLeft: body.seatsLeft ?? 8,
      featuredInPortal: Boolean(body.featuredInPortal),
      portalOrder: Number(body.portalOrder ?? 20),
      status: body.status || "published",
      source: body.source || "manual",
      novatourSessionId: body.novatourSessionId ?? null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const created = createTour(newTour);
    return new Response(JSON.stringify({ tour: created }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Failed to create tour" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
