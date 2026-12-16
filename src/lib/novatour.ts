import LZString from "lz-string";
import type { DepartureAirport, MealPlan, Tour } from "@/types/tour";

export interface NovatourDecodedLink {
  Language?: string;
  SessionId: number;
  AgencyId?: number;
  Theme?: string;
}

export interface NovatourImportedPreview {
  sessionId: number;
  agencyId: number | null;
  liveFetched: boolean;
  notice?: string;
  tourDraft: Tour;
}

export function decodeNovatourUrl(rawUrl: string): NovatourDecodedLink {
  const trimmed = rawUrl.trim();
  let queryToken = trimmed;

  if (trimmed.includes("?")) {
    const q = trimmed.split("?")[1] || "";
    queryToken = q.split("#")[0].trim();
  }
  if (!queryToken) {
    throw new Error("Missing compressed Novatour query string.");
  }

  const candidates = [
    LZString.decompressFromEncodedURIComponent(queryToken),
    LZString.decompressFromBase64(queryToken),
    LZString.decompressFromBase64(queryToken.replace(/-/g, "+").replace(/_/g, "/")),
  ];

  for (const jsonStr of candidates) {
    if (jsonStr && jsonStr.trim().startsWith("{")) {
      const parsed = JSON.parse(jsonStr) as NovatourDecodedLink;
      if (parsed.SessionId) return parsed;
    }
  }

  throw new Error("Could not decode Novatour research link parameters.");
}

function mapHotelStars(hotelClass?: number): number {
  if (!hotelClass) return 4;
  if (hotelClass >= 14) return 5;
  if (hotelClass >= 12) return 4;
  return 3;
}

function mapMealPlan(code?: string): MealPlan {
  const upper = (code || "").toUpperCase();
  if (upper === "UAL" || upper === "UAI") return "UAL";
  if (upper === "AI") return "AI";
  if (upper === "HB") return "HB";
  if (upper === "BB") return "BB";
  return "RO";
}

function mapCountry(countryCode?: string): { en: string; ka: string } {
  switch ((countryCode || "").toUpperCase()) {
    case "EG":
      return { en: "Egypt", ka: "ეგვიპტე" };
    case "TR":
      return { en: "Turkey", ka: "თურქეთი" };
    case "AE":
      return { en: "UAE", ka: "არაბთა გაერთიანებული საამიროები" };
    case "GR":
      return { en: "Greece", ka: "საბერძნეთი" };
    case "CY":
      return { en: "Cyprus", ka: "კვიპროსი" };
    case "MV":
      return { en: "Maldives", ka: "მალდივები" };
    default:
      return { en: "Resort Escape", ka: "საზღვაო კურორტი" };
  }
}

export async function importNovatourSession(options: {
  url: string;
  markupGel: number;
  markupMode?: "flat" | "percent";
  oldPriceDiscountPct?: number;
  autoFeatureInPortal?: boolean;
  isFlashDeal?: boolean;
}): Promise<NovatourImportedPreview[]> {
  const decoded = decodeNovatourUrl(options.url);
  const sessionId = decoded.SessionId;
  const agencyId = decoded.AgencyId ?? null;

  let priceRequest: Record<string, unknown> | null = null;
  let prices: Array<Record<string, unknown>> = [];
  let liveFetched = false;
  let notice: string | undefined;

  try {
    const headers = {
      "Content-Type": "application/json",
      Origin: "https://novatour.ge",
      Referer: "https://novatour.ge/",
      "User-Agent": "BodialaTravelStudio/1.0",
    };

    const [reqRes, pricesRes] = await Promise.all([
      fetch("https://asp.novatour.ge/Novatour/GetPriceRequest", {
        method: "POST",
        headers,
        body: JSON.stringify({ ID: sessionId }),
        signal: AbortSignal.timeout(7000),
      }),
      fetch("https://asp.novatour.ge/Novatour/GetPrices", {
        method: "POST",
        headers,
        body: JSON.stringify({ Language: "ka", SessionId: sessionId, Page: 1 }),
        signal: AbortSignal.timeout(7000),
      }),
    ]);

    if (reqRes.ok) {
      priceRequest = (await reqRes.json()) as Record<string, unknown>;
    }
    if (pricesRes.ok) {
      const pricesJson = (await pricesRes.json()) as {
        Prices?: Array<Record<string, unknown>>;
      };
      if (Array.isArray(pricesJson.Prices) && pricesJson.Prices.length > 0) {
        prices = pricesJson.Prices;
        liveFetched = true;
      } else {
        notice =
          "Novatour session returned 0 active rows (sessions expire after ~48h); generated editable template from decoded SessionId.";
      }
    }
  } catch {
    notice =
      "Could not reach asp.novatour.ge live endpoint; generated editable template from decoded Novatour link.";
  }

  const adults = Number(priceRequest?.Adults ?? 2) || 2;

  if (prices.length === 0) {
    const searchedHotels = (priceRequest?.SearchedHotels as Array<{ HotelName?: string }>) || [];
    const hotelName = searchedHotels[0]?.HotelName || `Novatour Session #${sessionId}`;
    const netGel = 5771;
    const markup =
      options.markupMode === "percent"
        ? Math.round((netGel * options.markupGel) / 100)
        : options.markupGel;
    const pairTotal = netGel + markup;
    const perPerson = Math.round(pairTotal / adults);
    const oldPriceGel =
      options.oldPriceDiscountPct && options.oldPriceDiscountPct > 0
        ? Math.round(perPerson / (1 - options.oldPriceDiscountPct / 100))
        : null;

    return [
      {
        sessionId,
        agencyId,
        liveFetched: false,
        notice,
        tourDraft: {
          id: `tour-nova-${sessionId}`,
          slug: `novatour-${sessionId}-${hotelName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          titleEn: hotelName,
          titleKa: `${hotelName} · Novatour საგზური`,
          subtitleEn: `Imported from Novatour Session #${sessionId}`,
          subtitleKa: `იმპორტირებული Novatour სესიიდან #${sessionId}`,
          descriptionEn: `Certified Novatour operator package for ${adults} adults with flights, hotel, transfer and insurance.`,
          descriptionKa: `ნოვატურის სერტიფიცირებული ტურპაკეტი ${adults} უფროსზე — ავიაბილეთებით, სასტუმროთი, ტრანსფერით და დაზღვევით.`,
          category: "beach-all-inclusive",
          countryEn: "Egypt",
          countryKa: "ეგვიპტე",
          destinationCityEn: "Sharm El Sheikh",
          destinationCityKa: "შარმ-ელ-შეიხი",
          lat: 27.9744,
          lng: 34.4222,
          departureAirports: ["TBS"],
          days: Number(priceRequest?.DurationMin ?? 7),
          nights: Math.max(1, Number(priceRequest?.DurationMin ?? 7) - 1),
          mealPlan: "AI",
          hotelStars: 5,
          bookingRating: 9.2,
          bookingReviewCount: 1200,
          bookingUrl: "https://www.booking.com",
          baseOperatorPriceGel: netGel,
          markupGel: markup,
          pricePerPersonGel: perPerson,
          oldPriceGel,
          groupPricing: {
            solo: Math.round(perPerson * 1.35),
            pair: pairTotal,
            friends4: pairTotal * 2,
            family2plus2: pairTotal * 2,
          },
          monthlyPrices: [],
          hotelTiers: [
            {
              id: "nova-default",
              name: hotelName,
              labelEn: "Standard Package",
              labelKa: "სტანდარტული პაკეტი",
              stars: 5,
              mealPlan: "AI",
              priceDeltaGel: 0,
            },
          ],
          multiCityStops: [],
          flightInfo: {
            airline: "Charter Airline",
            direct: Boolean(priceRequest?.DirectOnly ?? true),
            outboundRoute: "TBS → DEST",
            outboundTime: "08:20 → 10:45",
            returnTime: "03:05 → 07:20",
            checkedKg: 20,
            carryOnKg: 8,
            handbagKg: 3,
          },
          inclusionsEn: [
            "Round-trip flights from Tbilisi",
            `${hotelName} accommodation`,
            "Transfer & travel insurance",
          ],
          inclusionsKa: [
            "ორმხრივი ავიაბილეთები თბილისიდან",
            `სასტუმრო ${hotelName}`,
            "ტრანსფერი და სამოგზაურო დაზღვევა",
          ],
          exclusionsEn: ["Personal expenses"],
          exclusionsKa: ["პირადი ხარჯები"],
          images: ["/images/tours/sharm-baron-palms.jpg"],
          tags: ["Novatour Import", "All-Inclusive"],
          flags: {
            isFourFriendsDeal: false,
            isAdultsOnly: Boolean(priceRequest?.OnlyAdults),
            isFamilySpecial: false,
            isFlashDeal: Boolean(options.isFlashDeal),
            transferIncluded: Boolean(priceRequest?.Transfer ?? true),
            insuranceIncluded: Boolean(priceRequest?.Insurance ?? true),
            parkTicketIncluded: false,
            isMultiCity: false,
          },
          seatsLeft: 8,
          featuredInPortal: Boolean(options.autoFeatureInPortal),
          portalOrder: options.autoFeatureInPortal ? 2 : 20,
          status: "published",
          source: "novatour",
          novatourSessionId: String(sessionId),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
    ];
  }

  return prices.slice(0, 16).map((row, idx) => {
    const hotelName = String(row.HotelName || `Resort #${idx + 1}`);
    const netGel = Math.round(Number(row.Price || 3000));
    const markup =
      options.markupMode === "percent"
        ? Math.round((netGel * options.markupGel) / 100)
        : options.markupGel;
    const totalPairGel = netGel + markup;
    const perPerson = Math.round(totalPairGel / Math.max(1, adults));
    const oldPriceGel =
      options.oldPriceDiscountPct && options.oldPriceDiscountPct > 0
        ? Math.round(perPerson / (1 - options.oldPriceDiscountPct / 100))
        : null;
    const mealPlan = mapMealPlan(String(row.CateringCode || row.Catering || "AI"));
    const stars = mapHotelStars(Number(row.HotelClass));
    const country = mapCountry(String(row.CountryCode || ""));
    const cityName = String(row.CityName || country.en);
    const depAirport: DepartureAirport =
      String(row.OutboundCityCode || "TBS").toUpperCase() === "KUT" ? "KUT" : "TBS";
    const arrCode = String(row.ArrivalCityCode || "DEST");
    const thumbs = Array.isArray(row.Thumbnails)
      ? row.Thumbnails
          .slice(0, 12)
          .map((t) => `https://novatour.ge/images/hotelpics/${String(t)}`)
      : ["/images/tours/sharm-baron-palms.jpg"];

    const depLug = (row.DepartureLuggage as Record<string, number> | undefined) || {};
    const checkedKg = Number(depLug.LuggageKg ?? 20);
    const carryOnKg = Number(depLug.CarryOnKg ?? 8);
    const handbagKg = Number(depLug.HandbagKg ?? 3);
    const nights = Number(row.Nights ?? 6);
    const days = nights + 1;
    const ratingRaw = String(row.Rate || "8.8").replace(",", ".");
    const rating = Number.parseFloat(ratingRaw) || 8.8;
    const services = (row.Services as Record<string, boolean> | undefined) || {};
    const slugBase = `${hotelName}-${sessionId}-${idx + 1}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const depTime = String(row.OutboundFlightTime || "").slice(11, 16) || "08:20";
    const arrTime = String(row.OutboundLandingTime || "").slice(11, 16) || "10:45";
    const retDep = String(row.ReturnFlightTime || "").slice(11, 16) || "03:05";
    const retArr = String(row.ReturnLandingTime || "").slice(11, 16) || "07:20";

    return {
      sessionId,
      agencyId,
      liveFetched,
      notice,
      tourDraft: {
        id: `tour-nova-${sessionId}-${row.HotelID || idx}`,
        slug: slugBase,
        titleEn: `${hotelName} ${stars}★`,
        titleKa: `${hotelName} ${stars}★`,
        subtitleEn: `${cityName} · ${mealPlan} · Booking ${rating.toFixed(1)}★ · Direct ${depAirport} → ${arrCode}`,
        subtitleKa: `${cityName} · ${mealPlan} · Booking ${rating.toFixed(1)}★ · ${depAirport} → ${arrCode}`,
        descriptionEn: `Live Novatour certified package for ${hotelName} (${String(row.RoomName || "Standard Room")}) departing ${depAirport} on ${String(row.HotelCheckIn || "upcoming date")}. Includes ${checkedKg}+${carryOnKg}kg luggage, transfer & travel insurance.`,
        descriptionKa: `ნოვატურის ლაივ სესიიდან იმპორტირებული საგზური: ${hotelName} (${String(row.RoomName || "სტანდარტული ნომერი")}), გაფრენა ${depAirport}-დან (${String(row.HotelCheckIn || "")}). შედის ${checkedKg}+${carryOnKg}კგ ბარგი, ტრანსფერი და დაზღვევა.`,
        category: "beach-all-inclusive",
        countryEn: country.en,
        countryKa: country.ka,
        destinationCityEn: cityName,
        destinationCityKa: cityName,
        lat: Number(row.Lat || 27.9744),
        lng: Number(row.Lng || 34.4222),
        departureAirports: [depAirport],
        days,
        nights,
        mealPlan,
        hotelStars: stars,
        bookingRating: rating,
        bookingReviewCount: Number(row.RateCount || 500),
        bookingUrl: String(row.Bc || "https://www.booking.com"),
        baseOperatorPriceGel: netGel,
        markupGel: markup,
        pricePerPersonGel: perPerson,
        oldPriceGel,
        groupPricing: {
          solo: Math.round(perPerson * 1.35),
          pair: totalPairGel,
          friends4: totalPairGel * 2,
          family2plus2: totalPairGel * 2,
        },
        monthlyPrices: [
          {
            month: String(row.HotelCheckIn || "2027-02"),
            labelEn: String(row.HotelCheckIn || "Selected Date"),
            labelKa: String(row.HotelCheckIn || "არჩეული თარიღი"),
            priceGel: perPerson,
          },
        ],
        hotelTiers: [
          {
            id: "imported-room",
            name: String(row.RoomName || "Standard Room"),
            labelEn: `${String(row.RoomName || "Standard Room")} (${mealPlan})`,
            labelKa: `${String(row.RoomName || "Standard Room")} (${mealPlan})`,
            stars,
            mealPlan,
            bookingUrl: String(row.Bc || ""),
            priceDeltaGel: 0,
          },
        ],
        multiCityStops: [
          {
            cityEn: cityName,
            cityKa: cityName,
            nights,
            hotelName: `${hotelName} ${stars}★`,
            bookingUrl: String(row.Bc || ""),
          },
        ],
        flightInfo: {
          airline: String(row.OutboundTransportCompanyCode || "Charter"),
          direct: true,
          outboundRoute: `${depAirport} → ${arrCode}`,
          outboundTime: `${depTime} → ${arrTime}`,
          returnTime: `${retDep} → ${retArr}`,
          checkedKg,
          carryOnKg,
          handbagKg,
        },
        inclusionsEn: [
          `Direct flights ${depAirport} → ${arrCode}`,
          `${nights} nights at ${hotelName} ${stars}★`,
          `Meal plan: ${String(row.Catering || mealPlan)}`,
          `Luggage: ${checkedKg}kg + ${carryOnKg}kg`,
          services.Transfer ? "Airport transfer included" : "Check transfer option",
          services.Insurance ? "Travel insurance included" : "Insurance optional",
        ],
        inclusionsKa: [
          `პირდაპირი ფრენა ${depAirport} → ${arrCode}`,
          `${nights} ღამე ${hotelName} ${stars}★`,
          `კვება: ${String(row.Catering || mealPlan)}`,
          `ბარგი: ${checkedKg}კგ + ${carryOnKg}კგ`,
          ...(services.Transfer ? ["ორმხრივი ტრანსფერი"] : []),
          ...(services.Insurance ? ["სამოგზაურო დაზღვევა"] : []),
        ],
        exclusionsEn: ["Personal expenses"],
        exclusionsKa: ["პირადი ხარჯები"],
        images: thumbs,
        tags: [
          "Novatour Import",
          `${stars}★`,
          mealPlan,
          ...(Number(row.AdultHotel) === 1 ? ["Adults-Only"] : []),
        ],
        flags: {
          isFourFriendsDeal: false,
          isAdultsOnly: Number(row.AdultHotel) === 1,
          isFamilySpecial: false,
          isFlashDeal: Boolean(options.isFlashDeal),
          transferIncluded: Boolean(services.Transfer ?? true),
          insuranceIncluded: Boolean(services.Insurance ?? true),
          parkTicketIncluded: false,
          isMultiCity: false,
        },
        seatsLeft: Number(row.OutboundFreeSpace || 9),
        featuredInPortal: Boolean(options.autoFeatureInPortal) && idx === 0,
        portalOrder: options.autoFeatureInPortal && idx === 0 ? 2 : 15 + idx,
        status: "published",
        source: "novatour",
        novatourSessionId: String(sessionId),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };
  });
}
