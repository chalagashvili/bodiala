import type { APIRoute } from "astro";
import { z } from "zod";
import { createLead } from "@/lib/db";

const LeadSchema = z.object({
  tourId: z.string().nullable().optional(),
  tourTitle: z.string().min(1).max(200),
  customerName: z.string().min(1).max(120),
  phone: z.string().min(4).max(60),
  email: z.string().max(120).optional().default(""),
  travelerMode: z.enum(["solo", "pair", "friends4", "family2plus2"]).default("pair"),
  preferredMonth: z.string().max(80).optional().default(""),
  hotelTier: z.string().max(160).optional().default(""),
  estimatedTotalGel: z.number().nonnegative().optional().default(0),
  notes: z.string().max(1000).optional().default(""),
  installmentBank: z.string().max(60).optional(),
  installmentMonths: z.number().int().min(1).max(48).optional(),
  source: z.enum(["booking", "ai_brief"]).default("booking"),
});

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const parsed = LeadSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: "Validation failed", issues: z.flattenError(parsed.error) }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const lead = createLead({
      tourId: parsed.data.tourId ?? null,
      tourTitle: parsed.data.tourTitle,
      customerName: parsed.data.customerName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      travelerMode: parsed.data.travelerMode,
      preferredMonth: parsed.data.preferredMonth,
      hotelTier: parsed.data.hotelTier,
      estimatedTotalGel: parsed.data.estimatedTotalGel,
      notes: parsed.data.notes,
      installmentBank: parsed.data.installmentBank,
      installmentMonths: parsed.data.installmentMonths,
      source: parsed.data.source,
    });

    return new Response(JSON.stringify({ lead }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Could not save lead" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
