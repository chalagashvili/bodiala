import type { APIRoute } from "astro";
import { getTours } from "@/lib/db";

export const GET: APIRoute = async ({ url }) => {
  const airport = url.searchParams.get("airport");
  const meal = url.searchParams.get("meal");
  const maxPrice = Number(url.searchParams.get("maxPrice") || "0");
  let tours = getTours({ includeDrafts: false });

  if (airport && (airport === "TBS" || airport === "KUT")) {
    tours = tours.filter((t) => t.departureAirports.includes(airport));
  }
  if (meal) {
    tours = tours.filter((t) => t.mealPlan === meal);
  }
  if (maxPrice > 0) {
    tours = tours.filter((t) => t.pricePerPersonGel <= maxPrice);
  }

  return new Response(JSON.stringify({ tours }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
