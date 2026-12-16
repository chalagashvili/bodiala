import type { Tour } from "@/types/tour";

// Original packages store either the per-person cost or the group cost.
export function priceBasis(tour?: Partial<Tour> | null) {
  if (!tour?.pricePerPersonGel) return 1;
  const total = (tour.baseOperatorPriceGel ?? 0) + (tour.markupGel ?? 0);
  const count = Math.round(total / tour.pricePerPersonGel);
  return count > 1 && Math.round(total / count) === tour.pricePerPersonGel ? count : 1;
}

export function adjustedPrice(
  tour: Tour,
  markupGel: number,
  baseOperatorPriceGel = tour.baseOperatorPriceGel,
) {
  const pricePerPersonGel = Math.round((baseOperatorPriceGel + markupGel) / priceBasis(tour));
  const delta = pricePerPersonGel - tour.pricePerPersonGel;
  const g = tour.groupPricing;
  return {
    markupGel,
    baseOperatorPriceGel,
    pricePerPersonGel,
    groupPricing: {
      solo: g.solo + delta,
      pair: g.pair + delta * 2,
      friends4: g.friends4 + delta * 4,
      family2plus2: g.family2plus2 + delta * 4,
    },
    monthlyPrices: tour.monthlyPrices.map((m) => ({ ...m, priceGel: m.priceGel + delta })),
  };
}
