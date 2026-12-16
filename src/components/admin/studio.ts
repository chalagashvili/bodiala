import type { Lead } from "@/types/tour";

export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n).replaceAll(",", " ") + " ₾";
const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Tbilisi",
});
export const date = (iso: string) => stamp.format(new Date(iso)).replaceAll("/", ".").replace(",", " ·");
export const isUnread = (item: Lead) =>
  item.readAt === undefined ? item.status === "new" : item.readAt === null;
export const activity = (l: Lead) => l.lastMessageAt || l.createdAt;
export const sourceLabels = { booking: "ტურის ჯავშანი", ai_brief: "ინდივიდუალური ტური", message: "მიმოწერა" };
export const statuses = {
  new: "ახალი",
  contacted: "დავუკავშირდით",
  confirmed: "დადასტურებული",
  archived: "არქივში",
};
export const categories = {
  "euro-city-break": "ევროპის ქალაქები",
  "beach-all-inclusive": "სანაპირო",
  "multi-city": "რამდენიმე ქალაქი",
  "family-magic": "ოჯახური",
  "seasonal-carnival": "სეზონური",
};
export function matches(query: string, ...fields: unknown[]) {
  const text = fields.join(" ").toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((part) => text.includes(part));
}
export async function api<T>(path: string, method: string, body?: object): Promise<T> {
  const res = await fetch("/api/admin/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok)
    throw Error(
      res.status === 401
        ? "სესია დასრულდა. შედი ანგარიშში ხელახლა."
        : "მონაცემები ვერ შეინახა. სცადე ხელახლა.",
    );
  return res.json();
}

export function exportCsv(name: string, rows: unknown[][]) {
  const encode = (cell: unknown) => {
    const text = String(cell ?? "").replaceAll('"', '""');
    return '"' + (/^[\s]*[=+@-]/.test(text) ? "'" : "") + text + '"';
  };
  const blob = new Blob(["\uFEFF" + rows.map((row) => row.map(encode).join(",")).join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "bodiala-" + name + "-" + new Date().toISOString().slice(0, 10) + ".csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
