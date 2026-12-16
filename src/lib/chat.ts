import type { Lead } from "@/types/tour";

export const chatLifetimeSeconds = 7 * 24 * 60 * 60;

export function isChatOpen(lead: Lead) {
  return (
    lead.source === "message" &&
    !lead.chatClosedAt &&
    Date.now() < Date.parse(lead.createdAt) + chatLifetimeSeconds * 1000
  );
}
