import type { APIRoute } from "astro";
import { requireAdmin } from "@/lib/auth";
import { createDailyPhoto, getDailyPhotos } from "@/lib/db";

export const GET: APIRoute = async ({ cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  return new Response(JSON.stringify({ photos: getDailyPhotos() }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = requireAdmin(cookies);
  if (auth instanceof Response) return auth;
  try {
    const body = (await request.json()) as {
      titleEn?: string;
      titleKa?: string;
      locationEn?: string;
      locationKa?: string;
      captionEn?: string;
      captionKa?: string;
      imageUrl?: string;
      linkedCountry?: string;
    };
    const photo = createDailyPhoto({
      titleEn: body.titleEn || "New Destination",
      titleKa: body.titleKa || body.titleEn || "ახალი ლოკაცია",
      locationEn: body.locationEn || "Europe",
      locationKa: body.locationKa || body.locationEn || "ევროპა",
      captionEn: body.captionEn || "",
      captionKa: body.captionKa || body.captionEn || "",
      imageUrl: body.imageUrl || "/images/tours/wernigerode-daily.jpg",
      linkedCountry: body.linkedCountry || "Italy",
    });
    return new Response(JSON.stringify({ photo }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Failed to add daily photo" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
};
