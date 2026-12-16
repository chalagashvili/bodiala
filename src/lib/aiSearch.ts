import { months, meals } from "./i18n";
import type {
  AiScoredTour,
  AiSearchResponse,
  DepartureAirport,
  MealPlan,
  ParsedIntent,
  PublicTour as Tour,
  TravelerMode,
} from "@/types/tour";

const DESTINATION_MAP: Array<{ canonical: string; patterns: RegExp[] }> = [
  {
    canonical: "Italy",
    patterns: [
      /ital/i,
      /იტალი/,
      /rome/i,
      /რომი|რომში|რომის|რომიდან/,
      /venice/i,
      /ვენეც/,
      /florence/i,
      /ფლორენც/,
      /milan/i,
      /მილან/,
      /como/i,
      /კომო/,
      /verona/i,
      /ვერონ/,
    ],
  },
  { canonical: "France", patterns: [/franc/i, /paris/i, /პარიზ/, /disneyland/i, /დისნე/, /საფრანგეთ/] },
  {
    canonical: "Egypt",
    patterns: [/egypt/i, /ეგვიპტ/, /sharm/i, /შარმ/, /hurghada/i, /ჰურგად/, /red sea/i, /წითელი ზღვ/],
  },
  { canonical: "Turkey", patterns: [/turk/i, /თურქ/, /antaly/i, /ანტალ/, /bodrum/i, /ბოდრუმ/, /topkapi/i] },
  { canonical: "Spain", patterns: [/spain/i, /ესპან/, /barcelona/i, /ბარსელონ/, /madrid/i, /მადრიდ/] },
  { canonical: "Austria", patterns: [/austria/i, /ავსტრ/, /vienna/i, /ვენა/, /ვენის/, /ვენაში/] },
  { canonical: "Czechia", patterns: [/czech/i, /ჩეხ/, /prague/i, /პრაღ/] },
  { canonical: "Hungary", patterns: [/hungar/i, /უნგრ/, /budapest/i, /ბუდაპეშტ/] },
  { canonical: "Portugal", patterns: [/portug/i, /პორტუგ/, /lisbon/i, /ლისაბონ/] },
];

const MONTH_MAP: Array<{ monthPrefix: string; label: string; patterns: RegExp[] }> = [
  { monthPrefix: "-01", label: "January", patterns: [/jan/i, /იანვ/] },
  { monthPrefix: "-02", label: "February", patterns: [/feb/i, /თებერვ/] },
  { monthPrefix: "-03", label: "March", patterns: [/\bmar(ch)?\b/i, /მარტი|მარტშ|მარტს/] },
  { monthPrefix: "-04", label: "April", patterns: [/apr/i, /აპრილ/] },
  { monthPrefix: "-05", label: "May", patterns: [/\bmay\b/i, /მაის/] },
  { monthPrefix: "-06", label: "June", patterns: [/jun/i, /ივნის/] },
  { monthPrefix: "-07", label: "July", patterns: [/jul/i, /ივლის/] },
  { monthPrefix: "-08", label: "August", patterns: [/aug/i, /აგვისტ/] },
];

function extractLocalIntent(query: string): ParsedIntent {
  const q = query.trim().replace(/(\d)[\s\u00a0](?=\d{3}\b)/g, "$1");

  const destinations = DESTINATION_MAP.filter((d) => d.patterns.some((p) => p.test(q))).map(
    (d) => d.canonical,
  );

  // Extract budget in GEL (e.g. "under 1300", "1500 ლარამდე", "max 6500", "1,300₾")
  let maxBudgetGel: number | null = null;
  const budgetMatch =
    q.match(/(?:under|below|max|up to|budget|around|~|<=|<)?\s*([\d,]{3,6})\s*(?:gel|₾|lari|ლარ)/i) ||
    q.match(/(?:under|below|max|up to|ბიუჯეტი|მდე)\s*([\d,]{3,6})/i) ||
    q.match(/([\d,]{3,6})\s*(?:ლარამდე|ლარში|₾)/i);
  if (budgetMatch?.[1]) {
    const parsedNum = Number(budgetMatch[1].replace(/,/g, ""));
    if (!Number.isNaN(parsedNum) && parsedNum >= 300 && parsedNum <= 50000) {
      maxBudgetGel = parsedNum;
    }
  }

  let travelerMode: TravelerMode | null = null;
  if (/4\s*(?:friend|მეგობ|people|ადამიან)|ოთხი\s*მეგობ|friends4/i.test(q)) {
    travelerMode = "friends4";
  } else if (/family|ოჯახ|2\s*\+\s*2|kid|child|ბავშვ|disney|დისნე/i.test(q)) {
    travelerMode = "family2plus2";
  } else if (/2\s*(?:adult|people|person)|couple|romantic|წყვილ|2\s*უფროს|ორ\s*ადამ/i.test(q)) {
    travelerMode = "pair";
  } else if (/solo|1\s*(?:person|adult)|მარტო/i.test(q)) {
    travelerMode = "solo";
  }

  let departureAirport: DepartureAirport | null = null;
  if (/kutaisi|\bkut\b|ქუთაის/i.test(q)) departureAirport = "KUT";
  else if (/tbilisi|\btbs\b|თბილის/i.test(q)) departureAirport = "TBS";

  let mealPlan: MealPlan | null = null;
  if (/ultra\s*all|ual/i.test(q)) mealPlan = "UAL";
  else if (/all[\s-]*inclusive|\bai\b|ყველაფერი\s*შედის/i.test(q)) mealPlan = "AI";
  else if (/breakfast|\bbb\b|საუზმ/i.test(q)) mealPlan = "BB";

  let minStars: number | null = null;
  if (/5\s*(?:★|\*|star|ვარსკვლ)|luxury|ლუქს|პრემიუმ/i.test(q)) minStars = 5;
  else if (/4\s*(?:★|\*|star|ვარსკვლ)|comfort|კომფორტ/i.test(q)) minStars = 4;

  let durationRange: "3-4" | "5-7" | "8-9" | null = null;
  if (/(?:8|9)\s*(?:day|night|დღე|ღამ)|week\+|long/i.test(q)) durationRange = "8-9";
  else if (/(?:5|6|7)\s*(?:day|night|დღე|ღამ)/i.test(q)) durationRange = "5-7";
  else if (/(?:3|4)\s*(?:day|night|დღე|ღამ)|weekend|short|ექსპრეს/i.test(q)) durationRange = "3-4";

  let month: string | null = null;
  for (const m of MONTH_MAP) {
    if (m.patterns.some((p) => p.test(q))) {
      month = m.label;
      break;
    }
  }
  if (!month) {
    const index = months.en.findIndex(
      (name, i) => q.toLowerCase().includes(name.toLowerCase()) || q.includes(months.ka[i].slice(0, -1)),
    );
    if (index >= 0) month = months.en[index];
  }
  if (!month && /spring|გაზაფხულ/i.test(q)) month = "April";
  if (!month && /summer|ზაფხულ/i.test(q)) month = "June";
  if (!month && /winter|ზამთარ/i.test(q)) month = "February";

  const vibes: string[] = [];
  if (/beach|sea|warm|ზღვა|სანაპირო|მზე|resort|აუზ/i.test(q)) vibes.push("Beach & Sun");
  if (/adults[\s-]*only|quiet|honeymoon|თაფლობის|მხოლოდ უფროს/i.test(q)) vibes.push("Adults-Only");
  if (/romantic|რომანტ|carnival|კარნავალ/i.test(q)) vibes.push("Romantic");
  if (/multi[\s-]*city|rail|train|მატარებ|რამდენიმე ქალაქ/i.test(q)) vibes.push("Multi-City");
  if (/cheap|budget|deal|იაფ|აქცია|ფასდაკლ/i.test(q)) vibes.push("Best Value");
  if (/family|disney|პარკ|ოჯახ|ბავშვ/i.test(q)) vibes.push("Family Magic");

  const partsEn: string[] = [];
  const partsKa: string[] = [];
  if (destinations.length) {
    partsEn.push(destinations.join(", "));
    const names: Record<string, string> = {
      Italy: "იტალია",
      France: "საფრანგეთი",
      Egypt: "ეგვიპტე",
      Turkey: "თურქეთი",
      Spain: "ესპანეთი",
      Austria: "ავსტრია",
      Czechia: "ჩეხეთი",
      Hungary: "უნგრეთი",
      Portugal: "პორტუგალია",
    };
    partsKa.push(destinations.map((d) => names[d] || d).join(", "));
  }
  if (travelerMode === "friends4") {
    partsEn.push("4 Friends tier");
    partsKa.push("4 მეგობრის ტარიფი");
  } else if (travelerMode === "family2plus2") {
    partsEn.push("Family 2+2");
    partsKa.push("2 უფროსი და 2 ბავშვი");
  }
  if (departureAirport) {
    partsEn.push(`from ${departureAirport}`);
    partsKa.push(departureAirport === "TBS" ? "თბილისიდან" : "ქუთაისიდან");
  }
  if (maxBudgetGel) {
    partsEn.push(`up to ${maxBudgetGel.toLocaleString()}₾`);
    partsKa.push(`${maxBudgetGel.toLocaleString()}₾-მდე`);
  }
  if (mealPlan) {
    partsEn.push(mealPlan);
    partsKa.push(meals.ka[mealPlan]);
  }

  return {
    destinations,
    maxBudgetGel,
    travelerMode,
    departureAirport,
    mealPlan,
    minStars,
    durationRange,
    month,
    vibes,
    summaryEn: partsEn.length
      ? `Curated for ${partsEn.join(" · ")}`
      : "Showing top Bodiala matches for your prompt",
    summaryKa: partsKa.length
      ? `შერჩეულია: ${partsKa.join(" · ")}`
      : "ბოდიალას საუკეთესო შეთავაზებები თქვენი მოთხოვნით",
  };
}

async function tryGeminiIntent(query: string): Promise<ParsedIntent | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Parse this Georgian or English travel search query for Bodiala Travel (departing Tbilisi TBS or Kutaisi KUT, priced in GEL) into strict JSON matching this shape:
{"destinations": string[], "maxBudgetGel": number|null, "travelerMode": "solo"|"pair"|"friends4"|"family2plus2"|null, "departureAirport": "TBS"|"KUT"|null, "mealPlan": "RO"|"BB"|"HB"|"AI"|"UAL"|null, "minStars": number|null, "durationRange": "3-4"|"5-7"|"8-9"|null, "month": string|null, "vibes": string[], "summaryEn": string, "summaryKa": string}
Query: ${JSON.stringify(query)}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
        signal: AbortSignal.timeout(4500),
      },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    return JSON.parse(text) as ParsedIntent;
  } catch {
    return null;
  }
}

export async function runAiTourSearch(query: string, tours: Tour[]): Promise<AiSearchResponse> {
  const localIntent = extractLocalIntent(query);
  const geminiIntent = await tryGeminiIntent(query);
  const parsedIntent = geminiIntent ?? localIntent;
  const aiProvider = geminiIntent ? "gemini" : "local-nlp";

  const qLower = query.toLowerCase();

  const candidates = tours.filter((tour) => {
    const haystack = [
      tour.countryEn,
      tour.countryKa,
      tour.destinationCityEn,
      tour.destinationCityKa,
      tour.titleEn,
      tour.titleKa,
    ]
      .join(" ")
      .toLowerCase();
    if (
      parsedIntent.destinations.length &&
      !parsedIntent.destinations.some((d) => haystack.includes(d.toLowerCase()))
    )
      return false;
    if (parsedIntent.travelerMode === "family2plus2" && tour.flags.isAdultsOnly) return false;
    if (parsedIntent.vibes.includes("Beach & Sun") && tour.category !== "beach-all-inclusive") return false;
    if (parsedIntent.vibes.includes("Multi-City") && !tour.flags.isMultiCity) return false;
    return true;
  });
  const scored: AiScoredTour[] = candidates.map((tour) => {
    let score = 58;
    const reasonsEn: string[] = [];
    const reasonsKa: string[] = [];

    // Destination match
    if (parsedIntent.destinations.length > 0) {
      const destText = `${tour.countryEn} ${tour.destinationCityEn} ${tour.titleEn}`.toLowerCase();
      const matched = parsedIntent.destinations.some((d) => destText.includes(d.toLowerCase()));
      if (matched) {
        score += 24;
        reasonsEn.push(tour.countryEn);
        reasonsKa.push(tour.countryKa);
      } else {
        score -= 22;
      }
    }

    // Departure airport
    if (parsedIntent.departureAirport) {
      if (tour.departureAirports.includes(parsedIntent.departureAirport)) {
        score += 10;
        reasonsEn.push(`Departs ${parsedIntent.departureAirport}`);
        reasonsKa.push(`გაფრენა ${parsedIntent.departureAirport}`);
      } else {
        score -= 10;
      }
    }

    // Traveler mode match
    if (parsedIntent.travelerMode === "friends4" && tour.flags.isFourFriendsDeal) {
      score += 12;
      reasonsEn.push("4 Friends Deal");
      reasonsKa.push("4 მეგობრის აქცია");
    }
    if (parsedIntent.travelerMode === "family2plus2" && tour.flags.isFamilySpecial) {
      score += 14;
      reasonsEn.push("Family 2+2 Rate");
      reasonsKa.push("საოჯახო ტარიფი");
    }
    if (parsedIntent.travelerMode === "pair" && tour.flags.isAdultsOnly) {
      score += 8;
    }

    // Meal plan
    if (parsedIntent.mealPlan) {
      if (
        tour.mealPlan === parsedIntent.mealPlan ||
        (parsedIntent.mealPlan === "AI" && tour.mealPlan === "UAL")
      ) {
        score += 12;
        reasonsEn.push(tour.mealPlan);
        reasonsKa.push(tour.mealPlan);
      } else {
        score -= 8;
      }
    }

    // Stars
    if (parsedIntent.minStars && tour.hotelStars >= parsedIntent.minStars) {
      score += 8;
      reasonsEn.push(`${tour.hotelStars}★`);
      reasonsKa.push(`${tour.hotelStars}★`);
    }

    // Budget match
    if (parsedIntent.maxBudgetGel) {
      const mode = parsedIntent.travelerMode ?? "friends4";
      const comparablePrice =
        mode === "pair"
          ? tour.groupPricing.pair
          : mode === "family2plus2"
            ? tour.groupPricing.family2plus2
            : tour.pricePerPersonGel;

      // Also compare per-person if user typed per-person budget even with pair mode
      const bestComparable = Math.min(comparablePrice, tour.pricePerPersonGel);
      if (comparablePrice <= parsedIntent.maxBudgetGel) {
        score += 14;
        reasonsEn.push("Within budget");
        reasonsKa.push("ბიუჯეტში ჯდება");
      } else if (bestComparable <= parsedIntent.maxBudgetGel) {
        score += 9;
        reasonsEn.push(`${tour.pricePerPersonGel.toLocaleString()}₾/person`);
        reasonsKa.push(`${tour.pricePerPersonGel.toLocaleString()}₾/ადამ`);
      } else if (bestComparable <= parsedIntent.maxBudgetGel * 1.15) {
        score += 2;
      } else {
        score -= 16;
      }
    }

    // Vibe / keyword boosts
    for (const vibe of parsedIntent.vibes) {
      if (vibe === "Beach & Sun" && tour.category === "beach-all-inclusive") {
        score += 14;
        reasonsEn.push("Beach Resort");
        reasonsKa.push("სანაპირო კურორტი");
      }
      if (vibe === "Adults-Only" && tour.flags.isAdultsOnly) {
        score += 12;
        reasonsEn.push("Adults-Only");
        reasonsKa.push("მხოლოდ ზრდასრულებისთვის");
      }
      if (vibe === "Multi-City" && tour.flags.isMultiCity) {
        score += 12;
        reasonsEn.push("Multi-City");
        reasonsKa.push("რამდენიმე ქალაქი");
      }
      if (vibe === "Family Magic" && tour.flags.parkTicketIncluded) {
        score += 14;
        reasonsEn.push("Park Ticket");
        reasonsKa.push("პარკის ბილეთი");
      }
    }

    // Direct text bonus
    const haystack =
      `${tour.titleEn} ${tour.titleKa} ${tour.tags.join(" ")} ${tour.destinationCityEn} ${tour.destinationCityKa}`.toLowerCase();
    for (const token of qLower.split(/\s+/).filter((t) => t.length > 2)) {
      if (haystack.includes(token)) score += 3;
    }

    const clamped = Math.max(0, Math.min(99, Math.round(score)));
    return {
      tour,
      matchScore: clamped,
      matchReasonEn: reasonsEn.length ? reasonsEn.slice(0, 3).join(" · ") : "Curated Match",
      matchReasonKa: reasonsKa.length ? reasonsKa.slice(0, 3).join(" · ") : "შესაბამისი ტური",
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);

  return {
    query,
    parsedIntent,
    results: scored,
    aiProvider,
  };
}
