import { useState, useCallback, useEffect, useRef } from "react";
import type { Lead } from "@/types/tour";
import { api } from "./studio";

export type LeadChange =
  { read?: boolean; status?: Lead["status"]; operatorNotes?: string; starred?: boolean } | { text: string };
export function useInbox(initial: Lead[], active: boolean) {
  const [leads, setLeads] = useState(initial);
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const writing = useRef(false);
  const etag = useRef("");
  const refresh = useCallback(async (manual = false) => {
    if (writing.current) return;
    const seq = ++generation.current;
    if (manual) setRefreshing(true);
    try {
      const response = await fetch("/api/admin/leads", {
        cache: "no-store",
        headers: etag.current ? { "If-None-Match": etag.current } : {},
      });
      if (!response.ok && response.status !== 304) throw Error();
      const data = response.status === 304 ? null : await response.json();
      if (seq !== generation.current) return;
      if (data) {
        setLeads(data.leads);
        etag.current = response.headers.get("etag") || "";
      }
      setOffline(false);
    } catch {
      if (seq === generation.current) setOffline(true);
    } finally {
      if (manual) setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    const read = () => {
      if (!document.hidden) void refresh();
    };
    if (active) read();
    const timer = window.setInterval(read, active ? 8000 : 20000);
    document.addEventListener("visibilitychange", read);
    window.addEventListener("focus", read);
    return () => {
      generation.current++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
      window.removeEventListener("focus", read);
    };
  }, [active, refresh]);

  const change = useCallback(async (id: string, patch: LeadChange | null) => {
    if (writing.current) throw Error("დაელოდე შენახვას და სცადე ხელახლა.");
    generation.current++;
    writing.current = true;
    setBusy(true);
    try {
      const { lead } = await api<{ lead?: Lead }>(
        "leads/" + encodeURIComponent(id),
        patch ? ("text" in patch ? "POST" : "PUT") : "DELETE",
        patch ?? undefined,
      );
      etag.current = "";
      setLeads((prev) =>
        lead ? prev.map((row) => (row.id === id ? lead : row)) : prev.filter((row) => row.id !== id),
      );
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }, []);
  return { leads, refresh, refreshing, busy, change, offline };
}
export type InboxState = ReturnType<typeof useInbox>;
