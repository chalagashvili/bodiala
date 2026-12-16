import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import type { AgencySettings, DailyPhoto, Lead, Tour } from "@/types/tour";
import { DEFAULT_SETTINGS, SEED_DAILY_PHOTOS, SEED_TOURS } from "@/lib/seed";

interface DatabaseSyncLike {
  exec(sql: string): void;
  prepare(sql: string): {
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Record<string, unknown>[];
    run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
  };
}

let dbInstance: DatabaseSyncLike | null = null;

function getDb(): DatabaseSyncLike {
  if (dbInstance) return dbInstance;

  const dataDir = path.resolve(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "bodiala.db");

  const req = createRequire(import.meta.url);
  const { DatabaseSync } = req("node:sqlite") as {
    DatabaseSync: new (filename: string) => DatabaseSyncLike;
  };

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS tours (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      portal_order INTEGER NOT NULL DEFAULT 99,
      featured_in_portal INTEGER NOT NULL DEFAULT 0,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'new',
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS daily_photos (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      payload TEXT NOT NULL
    );
  `);

  dbInstance = db;
  seedIfEmpty(db);
  refreshSeedCopy(db);
  return db;
}

// Apply copy edits to the original demo rows only. Admin edits change updatedAt.
function refreshSeedCopy(db: DatabaseSyncLike): void {
  db.prepare(
    `UPDATE settings SET payload=json_set(payload,'$.sloganKa',?)
    WHERE key='agency' AND json_extract(payload,'$.sloganKa')=?`,
  ).run(DEFAULT_SETTINGS.sloganKa, "ტურისტული, რომელსაც არ სძინავს");
  const updateTour = db.prepare(`UPDATE tours SET payload = json_set(payload,
      '$.titleKa', ?, '$.subtitleKa', ?, '$.descriptionKa', ?, '$.inclusionsKa', json(?),
      '$.hotelTiers', json(?), '$.monthlyPrices', json(?), '$.images', json(?))
    WHERE id = ? AND updated_at = ? AND (json_extract(payload,'$.descriptionKa') <> ?
      OR json_extract(payload,'$.titleKa') <> ?)`);
  for (const t of SEED_TOURS) {
    updateTour.run(
      t.titleKa,
      t.subtitleKa,
      t.descriptionKa,
      JSON.stringify(t.inclusionsKa),
      JSON.stringify(t.hotelTiers),
      JSON.stringify(t.monthlyPrices),
      JSON.stringify(t.images),
      t.id,
      t.updatedAt,
      t.descriptionKa,
      t.titleKa,
    );
  }
  const updatePhoto =
    db.prepare(`UPDATE daily_photos SET payload=json_set(payload,'$.titleKa',?,'$.captionKa',?)
    WHERE id=? AND created_at=? AND json_extract(payload,'$.captionKa') <> ?`);
  for (const p of SEED_DAILY_PHOTOS) updatePhoto.run(p.titleKa, p.captionKa, p.id, p.createdAt, p.captionKa);
}

function seedIfEmpty(db: DatabaseSyncLike): void {
  // An empty collection can be intentional once the operator has started using the studio.
  if (db.prepare("SELECT key FROM settings WHERE key = 'agency'").get()) return;
  const tourCountRow = db.prepare("SELECT COUNT(*) as cnt FROM tours").get();
  if (!tourCountRow || Number(tourCountRow.cnt) === 0) {
    const insertTour = db.prepare(
      "INSERT INTO tours (id, slug, status, portal_order, featured_in_portal, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );
    for (const tour of SEED_TOURS) {
      insertTour.run(
        tour.id,
        tour.slug,
        tour.status,
        tour.portalOrder,
        tour.featuredInPortal ? 1 : 0,
        JSON.stringify(tour),
        tour.createdAt,
        tour.updatedAt,
      );
    }
  }

  const photoCountRow = db.prepare("SELECT COUNT(*) as cnt FROM daily_photos").get();
  if (!photoCountRow || Number(photoCountRow.cnt) === 0) {
    const insertPhoto = db.prepare("INSERT INTO daily_photos (id, payload, created_at) VALUES (?, ?, ?)");
    for (const photo of SEED_DAILY_PHOTOS) {
      insertPhoto.run(photo.id, JSON.stringify(photo), photo.createdAt);
    }
  }

  db.prepare("INSERT INTO settings (key, payload) VALUES ('agency', ?)").run(
    JSON.stringify(DEFAULT_SETTINGS),
  );
}

export function getTours(options?: { includeDrafts?: boolean }): Tour[] {
  const db = getDb();
  const sql = options?.includeDrafts
    ? "SELECT payload FROM tours ORDER BY featured_in_portal DESC, portal_order ASC, created_at DESC"
    : "SELECT payload FROM tours WHERE status = 'published' ORDER BY featured_in_portal DESC, portal_order ASC, created_at DESC";
  const rows = db.prepare(sql).all();
  return rows.map((r) => JSON.parse(String(r.payload)) as Tour);
}

export function getTourBySlug(slug: string, includeDrafts = false): Tour | null {
  const db = getDb();
  const sql = includeDrafts
    ? "SELECT payload FROM tours WHERE slug = ?"
    : "SELECT payload FROM tours WHERE slug = ? AND status = 'published'";
  const row = db.prepare(sql).get(slug);
  return row ? (JSON.parse(String(row.payload)) as Tour) : null;
}

export function getTourById(id: string): Tour | null {
  const db = getDb();
  const row = db.prepare("SELECT payload FROM tours WHERE id = ?").get(id);
  return row ? (JSON.parse(String(row.payload)) as Tour) : null;
}

export function createTour(tour: Tour): Tour {
  const db = getDb();
  const existingSlug = db.prepare("SELECT id FROM tours WHERE slug = ?").get(tour.slug);
  const finalSlug = existingSlug ? `${tour.slug}-${Date.now().toString(36)}` : tour.slug;
  const now = new Date().toISOString();
  const record: Tour = {
    ...tour,
    id: tour.id || `tour-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    slug: finalSlug,
    createdAt: tour.createdAt || now,
    updatedAt: now,
  };
  db.prepare(
    "INSERT INTO tours (id, slug, status, portal_order, featured_in_portal, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    record.id,
    record.slug,
    record.status,
    record.portalOrder,
    record.featuredInPortal ? 1 : 0,
    JSON.stringify(record),
    record.createdAt,
    record.updatedAt,
  );
  return record;
}

export function updateTour(id: string, patch: Partial<Tour>): Tour | null {
  const existing = getTourById(id);
  if (!existing) return null;
  const updated: Tour = {
    ...existing,
    ...patch,
    id: existing.id,
    updatedAt: new Date().toISOString(),
  };
  const db = getDb();
  db.prepare(
    "UPDATE tours SET slug = ?, status = ?, portal_order = ?, featured_in_portal = ?, payload = ?, updated_at = ? WHERE id = ?",
  ).run(
    updated.slug,
    updated.status,
    updated.portalOrder,
    updated.featuredInPortal ? 1 : 0,
    JSON.stringify(updated),
    updated.updatedAt,
    id,
  );
  return updated;
}

export function deleteTour(id: string): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM tours WHERE id = ?").run(id);
  return result.changes > 0;
}

export function getLeads(): Lead[] {
  const db = getDb();
  // Retire the old example inquiries without deleting anything from existing installations.
  const rows = db
    .prepare(
      "SELECT payload FROM leads WHERE id NOT IN ('lead-sample-1','lead-sample-2','lead-sample-3') ORDER BY created_at DESC",
    )
    .all();
  return rows.map((r) => JSON.parse(String(r.payload)) as Lead);
}

export function createLead(
  lead: Omit<Lead, "id" | "createdAt" | "status"> & { status?: Lead["status"] },
  chatId?: string,
): Lead {
  const db = getDb();
  const now = new Date().toISOString();
  const record: Lead = {
    ...lead,
    id: chatId ?? `lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    status: lead.status ?? "new",
    createdAt: now,
  };
  db.prepare("INSERT INTO leads (id, status, payload, created_at) VALUES (?, ?, ?, ?)").run(
    record.id,
    record.status,
    JSON.stringify(record),
    record.createdAt,
  );
  return record;
}

export function getLead(id: string): Lead | null {
  const db = getDb();
  const row = db.prepare("SELECT payload FROM leads WHERE id = ?").get(id);
  if (!row) return null;
  return JSON.parse(String(row.payload)) as Lead;
}

export function updateLead(id: string, patch: Partial<Lead>): Lead | null {
  const db = getDb();
  const existing = getLead(id);
  if (!existing) return null;
  const updated: Lead = { ...existing, ...patch, id: existing.id };
  db.prepare("UPDATE leads SET status = ?, payload = ? WHERE id = ?").run(
    updated.status,
    JSON.stringify(updated),
    id,
  );
  return updated;
}

export function deleteLead(id: string): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM leads WHERE id = ?").run(id);
  return result.changes > 0;
}

export function getDailyPhotos(): DailyPhoto[] {
  const db = getDb();
  const rows = db.prepare("SELECT payload FROM daily_photos ORDER BY created_at DESC").all();
  return rows.map((r) => JSON.parse(String(r.payload)) as DailyPhoto);
}

export function createDailyPhoto(photo: Omit<DailyPhoto, "id" | "createdAt">): DailyPhoto {
  const db = getDb();
  const now = new Date().toISOString();
  const record: DailyPhoto = {
    ...photo,
    id: `daily-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
  };
  db.prepare("INSERT INTO daily_photos (id, payload, created_at) VALUES (?, ?, ?)").run(
    record.id,
    JSON.stringify(record),
    record.createdAt,
  );
  return record;
}

export function deleteDailyPhoto(id: string): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM daily_photos WHERE id = ?").run(id);
  return result.changes > 0;
}

export function getSettings(): AgencySettings {
  const db = getDb();
  const row = db.prepare("SELECT payload FROM settings WHERE key = 'agency'").get();
  return row ? (JSON.parse(String(row.payload)) as AgencySettings) : DEFAULT_SETTINGS;
}

export function updateSettings(patch: Partial<AgencySettings>): AgencySettings {
  const current = getSettings();
  const updated: AgencySettings = { ...current, ...patch };
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO settings (key, payload) VALUES ('agency', ?)").run(
    JSON.stringify(updated),
  );
  return updated;
}

// Use these projections on every public server-rendered page and JSON endpoint.
function publicTour({ baseOperatorPriceGel, markupGel, novatourSessionId, ...tour }: Tour) {
  return tour;
}
export function getPublicTours() {
  return getTours().map(publicTour);
}
export function getPublicTourBySlug(slug: string) {
  const tour = getTourBySlug(slug);
  return tour && publicTour(tour);
}
export function getPublicSettings() {
  const { defaultMarkupGel, ...settings } = getSettings();
  return settings;
}
