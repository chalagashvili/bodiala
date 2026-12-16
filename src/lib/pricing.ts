import type { PublicTour as Tour, TravelerMode } from "@/types/tour";
export function quote(
  tour: Pick<Tour, "groupPricing" | "monthlyPrices" | "pricePerPersonGel" | "hotelTiers">,
  mode: TravelerMode,
  tier = 0,
  month = 0,
) {
  const count = mode === "pair" ? 2 : mode === "solo" ? 1 : 4;
  const monthDelta = (tour.monthlyPrices[month]?.priceGel ?? tour.pricePerPersonGel) - tour.pricePerPersonGel;
  const tierDelta = tour.hotelTiers[tier]?.priceDeltaGel ?? 0;
  const total = Math.max(0, tour.groupPricing[mode] + (monthDelta + tierDelta) * count);
  return { total, count, perPerson: Math.round(total / count) };
}
