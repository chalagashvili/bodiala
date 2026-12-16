import { isChatOpen } from "./chat";
import { getLead, updateLead } from "./db";
import type { ChatMessage } from "@/types/tour";

export function appendMessage(id: string, author: ChatMessage["author"], text: string) {
  const current = getLead(id);
  if (!current || !isChatOpen(current)) return null;
  const at = new Date().toISOString();
  const visitor = author === "visitor";
  return updateLead(id, {
    messages: [...(current.messages ?? []), { author, text, at }],
    lastMessageAt: at,
    readAt: visitor ? null : at,
    status: visitor
      ? current.status === "archived"
        ? "new"
        : current.status
      : current.status === "new"
        ? "contacted"
        : current.status,
  });
}
