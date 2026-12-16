import { createHash, randomBytes } from "node:crypto";
import type { APIRoute, AstroCookies } from "astro";
import { z } from "zod";
import { createLead, getLead, updateLead } from "@/lib/db";
import { isChatOpen, chatLifetimeSeconds } from "@/lib/chat";
import { appendMessage } from "@/lib/conversation";
import type { Lead } from "@/types/tour";

const cookie = "bodiala_chat";
// Only the browser has the opaque secret. Neither the admin lead ID nor a phone number can open a chat.
function chatId(secret: string) {
  return "chat-" + createHash("sha256").update(secret).digest("hex");
}

function current(cookies: AstroCookies) {
  const secret = cookies.get(cookie)?.value;
  if (!secret) return null;
  const lead = getLead(chatId(secret));
  if (!lead || !isChatOpen(lead)) return null;
  return lead;
}

function respond(lead: Lead | null, status = 200) {
  return Response.json(
    {
      messages: lead
        ? [{ author: "visitor", text: lead.notes, at: lead.createdAt }, ...(lead.messages ?? [])]
        : [],
    },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

const input = z.object({
  text: z.string().trim().min(1).max(1000),
  name: z.string().trim().min(1).max(120).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ().-]{5,40}$/)
    .refine((s) => s.replace(/\D/g, "").length >= 5)
    .optional(),
});

export const GET: APIRoute = ({ cookies }) => respond(current(cookies));

export const POST: APIRoute = async ({ request, cookies, url }) => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return respond(null, 415);
  const data = input.safeParse(await request.json().catch(() => null));
  if (!data.success) return respond(null, 400);
  const { name, phone, text } = data.data;
  const previous = current(cookies);
  if (previous) {
    if (name || phone) return respond(null, 409);
    if ((previous.messages?.length ?? 0) >= 250) return respond(null, 429);
    return respond(appendMessage(previous.id, "visitor", text));
  }
  if (!name || !phone) return respond(null, 410);
  const token = randomBytes(32).toString("hex");
  const lead = createLead(
    {
      customerName: name,
      phone,
      email: "",
      source: "message",
      notes: text,
      tourId: null,
      tourTitle: "შეტყობინება საიტიდან",
      travelerMode: "pair",
      hotelTier: "",
      preferredMonth: "",
      estimatedTotalGel: 0,
    },
    chatId(token),
  );
  cookies.set(cookie, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    maxAge: chatLifetimeSeconds,
    path: "/api/messages",
  });
  return respond(lead, 201);
};

// Forget the current conversation on a shared device. The agency keeps the received messages.
export const DELETE: APIRoute = ({ cookies }) => {
  const lead = current(cookies);
  if (lead) updateLead(lead.id, { chatClosedAt: new Date().toISOString() });
  cookies.delete(cookie, { path: "/api/messages" });
  return respond(null);
};
