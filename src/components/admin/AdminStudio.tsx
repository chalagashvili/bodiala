import { type SyntheticEvent, useState } from "react";
import {
  Camera,
  Check,
  Copy,
  CopyPlus,
  Download,
  Edit3,
  ExternalLink,
  Link2,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { BodialaLogo } from "@/components/brand/BodialaLogo";
import { generateGeorgianFacebookPost } from "@/components/admin/fbGenerator";
import { TourEditorModal } from "@/components/admin/TourEditorModal";
import { NovatourImporterTab } from "@/components/admin/NovatourImporterTab";
import { SocialCardGeneratorModal } from "@/components/admin/SocialCardGeneratorModal";
import type { AgencySettings, DailyPhoto, Lead, Tour } from "@/types/tour";

interface AdminStudioProps {
  initialAuthenticated: boolean;
  initialEmail: string | null;
  initialTours: Tour[];
  initialLeads: Lead[];
  initialPhotos: DailyPhoto[];
  initialSettings: AgencySettings;
}

type AdminTab = "tours" | "novatour" | "leads" | "daily";

export function AdminStudio({
  initialAuthenticated,
  initialEmail,
  initialTours,
  initialLeads,
  initialPhotos,
  initialSettings,
}: AdminStudioProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [email, setEmail] = useState(initialEmail || "mariami@bodiala.ge");
  const [password, setPassword] = useState("bodiala2026");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>("tours");
  const [tours, setTours] = useState<Tour[]>(initialTours);
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [photos, setPhotos] = useState<DailyPhoto[]>(initialPhotos);
  const [settings, setSettings] = useState<AgencySettings>(initialSettings);

  const [searchTerm, setSearchTerm] = useState("");
  const [editingTour, setEditingTour] = useState<Partial<Tour> | null>(null);
  const [socialTour, setSocialTour] = useState<Tour | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [resyncToast, setResyncToast] = useState<string>("");
  const [resyncingId, setResyncingId] = useState<string | null>(null);

  const [leadStatusFilter, setLeadStatusFilter] = useState<"all" | Lead["status"]>("all");
  const [leadSearch, setLeadSearch] = useState("");
  const [leadNoteDrafts, setLeadNoteDrafts] = useState<Record<string, string>>({});

  const [newPhoto, setNewPhoto] = useState({
    titleEn: "",
    titleKa: "",
    locationEn: "",
    captionKa: "",
    imageUrl: "/images/tours/wernigerode-daily.jpg",
    linkedCountry: "Italy",
  });
  const [settingsSaved, setSettingsSaved] = useState(false);

  const handleLogin = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error("Invalid email or password");

      const [tRes, lRes, pRes, sRes] = await Promise.all([
        fetch("/api/admin/tours"),
        fetch("/api/admin/leads"),
        fetch("/api/admin/daily-photos"),
        fetch("/api/admin/settings"),
      ]);
      if (tRes.ok) setTours(((await tRes.json()) as { tours: Tour[] }).tours);
      if (lRes.ok) setLeads(((await lRes.json()) as { leads: Lead[] }).leads);
      if (pRes.ok) setPhotos(((await pRes.json()) as { photos: DailyPhoto[] }).photos);
      if (sRes.ok) setSettings(((await sRes.json()) as { settings: AgencySettings }).settings);

      setAuthenticated(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    setAuthenticated(false);
  };

  const handleSaveTour = async (tourData: Partial<Tour>) => {
    if (tourData.id) {
      const res = await fetch(`/api/admin/tours/${tourData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tourData),
      });
      if (res.ok) {
        const { tour } = (await res.json()) as { tour: Tour };
        setTours((prev) => prev.map((t) => (t.id === tour.id ? tour : t)));
      }
    } else {
      const res = await fetch("/api/admin/tours", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tourData),
      });
      if (res.ok) {
        const { tour } = (await res.json()) as { tour: Tour };
        setTours((prev) => [tour, ...prev]);
      }
    }
  };

  const handleStepMarkup = async (tour: Tour, delta: number) => {
    const nextMarkup = Math.max(50, tour.markupGel + delta);
    const nextPp = Math.max(200, tour.pricePerPersonGel + delta);
    await handleSaveTour({
      id: tour.id,
      markupGel: nextMarkup,
      pricePerPersonGel: nextPp,
      groupPricing: {
        solo: Math.max(300, tour.groupPricing.solo + delta),
        pair: Math.max(400, tour.groupPricing.pair + delta * 2),
        friends4: Math.max(800, tour.groupPricing.friends4 + delta * 4),
        family2plus2: Math.max(800, tour.groupPricing.family2plus2 + delta * 4),
      },
    });
  };

  const handleDuplicateTour = async (tour: Tour) => {
    const res = await fetch(`/api/admin/tours/${tour.id}/duplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (res.ok) {
      const { tour: cloned } = (await res.json()) as { tour: Tour };
      setTours((prev) => [cloned, ...prev]);
      setResyncToast(`Duplicated "${tour.titleEn}" as Draft.`);
      window.setTimeout(() => setResyncToast(""), 3500);
    }
  };

  const handleNovatourResync = async (tour: Tour) => {
    setResyncingId(tour.id);
    try {
      const res = await fetch("/api/admin/novatour-resync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tourId: tour.id }),
      });
      if (res.ok) {
        const json = (await res.json()) as { tour: Tour; message: string };
        setTours((prev) => prev.map((t) => (t.id === json.tour.id ? json.tour : t)));
        setResyncToast(json.message);
        window.setTimeout(() => setResyncToast(""), 4500);
      }
    } finally {
      setResyncingId(null);
    }
  };

  const handleDeleteTour = async (id: string) => {
    const res = await fetch(`/api/admin/tours/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    });
    if (res.ok) {
      setTours((prev) => prev.filter((t) => t.id !== id));
    }
  };

  const handleTogglePortal = async (tour: Tour) => {
    await handleSaveTour({
      id: tour.id,
      featuredInPortal: !tour.featuredInPortal,
    });
  };

  const handleCopyFbPost = async (tour: Tour) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://bodiala.ge";
    const text = generateGeorgianFacebookPost(tour, settings, origin);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard fallback
    }
    setCopiedId(tour.id);
    window.setTimeout(() => setCopiedId(null), 2200);
  };

  const handleUpdateLead = async (lead: Lead, patch: Partial<Lead>) => {
    const res = await fetch(`/api/admin/leads/${lead.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const { lead: updated } = (await res.json()) as { lead: Lead };
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    }
  };

  const handleDeleteLead = async (id: string) => {
    const res = await fetch(`/api/admin/leads/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    });
    if (res.ok) setLeads((prev) => prev.filter((l) => l.id !== id));
  };

  const handleExportLeadsCsv = () => {
    const headers = [
      "ID",
      "Status",
      "Source",
      "Customer",
      "Phone",
      "Tour",
      "Mode",
      "TotalGEL",
      "Installment",
      "Notes",
      "OperatorNotes",
      "CreatedAt",
    ];
    const escapeCsv = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = leads.map((l) =>
      [
        l.id,
        l.status,
        l.source,
        l.customerName,
        l.phone,
        l.tourTitle,
        l.travelerMode,
        l.estimatedTotalGel,
        l.installmentBank ? `${l.installmentBank} (${l.installmentMonths}m)` : "",
        l.notes,
        l.operatorNotes || "",
        l.createdAt,
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bodiala-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddDailyPhoto = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await fetch("/api/admin/daily-photos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPhoto),
    });
    if (res.ok) {
      const { photo } = (await res.json()) as { photo: DailyPhoto };
      setPhotos((prev) => [photo, ...prev]);
      setNewPhoto({
        titleEn: "",
        titleKa: "",
        locationEn: "",
        captionKa: "",
        imageUrl: "/images/tours/wernigerode-daily.jpg",
        linkedCountry: "Italy",
      });
    }
  };

  const handleDeletePhoto = async (id: string) => {
    const res = await fetch(`/api/admin/daily-photos/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    });
    if (res.ok) setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSaveSettings = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setSettingsSaved(true);
      window.setTimeout(() => setSettingsSaved(false), 2000);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-[32px] bg-white p-8 border border-[#1A1816]/8 shadow-modern-dock">
          <div className="flex items-center justify-between">
            <BodialaLogo variant="dark" />
            <a href="/" className="text-xs font-semibold text-[#6B6258] hover:text-[#1A1816]">
              ← Website
            </a>
          </div>
          <h1 className="mt-6 font-serif text-3xl font-semibold text-[#1A1816]">
            Bodiala Agency Studio
          </h1>
          <p className="mt-1 text-xs text-[#6B6258]">
            Manage tours, run 1-click Novatour imports, generate Story/FB graphics & track client leads.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#6B6258] mb-1">
                Operator Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#1A1816]/15 px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#6B6258] mb-1">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#1A1816]/15 px-4 py-2.5 text-sm"
              />
            </div>
            {authError && <p className="text-xs text-red-600">{authError}</p>}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-[#DF5A38] hover:bg-[#c84a29] text-white py-3 text-sm font-semibold shadow-sm cursor-pointer"
            >
              {loggingIn ? "Signing In..." : "Enter Admin Studio"}
            </button>
          </form>

          <div className="mt-5 rounded-2xl bg-[#F6F2EB] p-3.5 text-[11px] font-mono text-[#6B6258]">
            Demo Operator: <strong>mariami@bodiala.ge</strong> / <strong>bodiala2026</strong>
          </div>
        </div>
      </div>
    );
  }

  // Executive KPIs
  const publishedCount = tours.filter((t) => t.status === "published").length;
  const novatourCount = tours.filter((t) => t.source === "novatour").length;
  const newLeadCount = leads.filter((l) => l.status === "new").length;
  const pipelineGel = leads
    .filter((l) => l.status !== "archived")
    .reduce((acc, l) => acc + (l.estimatedTotalGel || 0), 0);
  const avgMarkupGel = tours.length
    ? Math.round(tours.reduce((acc, t) => acc + t.markupGel, 0) / tours.length)
    : 0;

  const filteredTours = tours.filter((t) =>
    `${t.titleEn} ${t.titleKa} ${t.countryEn} ${t.destinationCityEn}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  const filteredLeads = leads.filter((l) => {
    if (leadStatusFilter !== "all" && l.status !== leadStatusFilter) return false;
    if (
      leadSearch.trim() &&
      !`${l.customerName} ${l.phone} ${l.tourTitle} ${l.notes}`
        .toLowerCase()
        .includes(leadSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen pb-20">
      {/* Studio Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-[#1A1816]/8 px-4 py-3">
        <div className="mx-auto max-w-[1380px] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <a href="/">
              <BodialaLogo variant="dark" />
            </a>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#F6F2EB] px-3 py-1 font-mono text-[10.5px] font-semibold text-[#DF5A38]">
              <Sparkles className="w-3 h-3" />
              OPERATOR STUDIO
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#F6F2EB] p-1 rounded-full">
            {(
              [
                { id: "tours", label: `Tours (${tours.length})`, icon: Package },
                { id: "novatour", label: "1-Click Novatour", icon: Link2 },
                { id: "leads", label: `Leads (${leads.length})`, icon: Users },
                { id: "daily", label: "Daily Photo & Settings", icon: Camera },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    tab === item.id
                      ? "bg-[#1A1816] text-white shadow-sm"
                      : "text-[#6B6258] hover:text-[#1A1816]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/explore"
              className="inline-flex items-center gap-1 rounded-full bg-[#F6F2EB] px-3.5 py-2 text-xs font-semibold text-[#1A1816]"
            >
              <span>Live Site</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#1A1816]/12 px-3.5 py-2 text-xs font-semibold text-[#6B6258] hover:text-red-600 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1380px] px-4 pt-6 space-y-6">
        {/* Executive 4-Card KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white p-4 border border-[#1A1816]/8 shadow-modern-card">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B6258]">
              PUBLISHED LISTINGS
            </div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-[#1A1816]">
              {publishedCount}
            </div>
            <div className="mt-0.5 text-[11px] text-[#1C6DD0] font-semibold">
              {novatourCount} Novatour-synced · {tours.length - novatourCount} Custom
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 border border-[#1A1816]/8 shadow-modern-card">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B6258]">
              NEW CLIENT INQUIRIES
            </div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-[#DF5A38]">
              {newLeadCount}
            </div>
            <div className="mt-0.5 text-[11px] text-[#6B6258]">
              Out of {leads.length} total CRM leads
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 border border-[#1A1816]/8 shadow-modern-card">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B6258]">
              ACTIVE PIPELINE
            </div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-[#1A1816] tabular-nums">
              {pipelineGel.toLocaleString()} ₾
            </div>
            <div className="mt-0.5 text-[11px] text-emerald-700 font-semibold">
              Booking locks + AI briefs
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 border border-[#1A1816]/8 shadow-modern-card">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B6258]">
              AVG AGENCY MARKUP
            </div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-[#1A1816]">
              +{avgMarkupGel} ₾
            </div>
            <div className="mt-0.5 text-[11px] text-[#6B6258]">
              Instant ±50₾ stepper active
            </div>
          </div>
        </div>

        {resyncToast && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
            {resyncToast}
          </div>
        )}

        {/* TAB 1: TOURS MANAGER */}
        {tab === "tours" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <input
                type="search"
                placeholder="Search tours by city, country or title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-80 rounded-full bg-white border border-[#1A1816]/12 px-5 py-2.5 text-sm shadow-modern-card"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab("novatour")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1C6DD0] hover:bg-[#175bb0] text-white px-4 py-2.5 text-xs font-semibold shadow-sm cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>1-Click Novatour Import</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTour({})}
                  className="inline-flex items-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] text-white px-5 py-2.5 text-xs font-semibold shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Tour</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {filteredTours.map((tour) => (
                <div
                  key={tour.id}
                  className="rounded-[24px] bg-white p-4 sm:p-5 border border-[#1A1816]/8 shadow-modern-card flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={tour.images[0]}
                      alt={tour.titleEn}
                      className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-[#EFE9DF]"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            tour.status === "published"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {tour.status}
                        </span>
                        <span className="font-mono text-[10.5px] font-semibold text-[#6B6258]">
                          {tour.departureAirports.join("/")} · {tour.days}D/{tour.nights}N ·{" "}
                          {tour.mealPlan} · {tour.source.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-[#1A1816] truncate">
                        {tour.titleEn}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2.5 font-mono text-xs">
                        <span className="text-[#6B6258]">
                          Net: {tour.baseOperatorPriceGel.toLocaleString()}₾
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F2EB] px-2 py-0.5 text-[#DF5A38] font-bold">
                          <button
                            type="button"
                            onClick={() => void handleStepMarkup(tour, -50)}
                            className="px-1 hover:text-[#1A1816] cursor-pointer"
                            title="-50₾ markup"
                          >
                            −
                          </button>
                          <span>+{tour.markupGel}₾</span>
                          <button
                            type="button"
                            onClick={() => void handleStepMarkup(tour, 50)}
                            className="px-1 hover:text-[#1A1816] cursor-pointer"
                            title="+50₾ markup"
                          >
                            +
                          </button>
                        </span>
                        <span className="font-bold text-[#1A1816]">
                          Public: {tour.pricePerPersonGel.toLocaleString()}₾ pp
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {tour.source === "novatour" && tour.novatourSessionId && (
                      <button
                        type="button"
                        disabled={resyncingId === tour.id}
                        onClick={() => void handleNovatourResync(tour)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#1C6DD0]/10 hover:bg-[#1C6DD0] text-[#1C6DD0] hover:text-white px-3 py-2 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            resyncingId === tour.id ? "animate-spin" : ""
                          }`}
                        />
                        <span>Re-Sync</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleTogglePortal(tour)}
                      className={`rounded-full px-3 py-2 text-xs font-semibold border cursor-pointer ${
                        tour.featuredInPortal
                          ? "bg-[#1C6DD0] text-white border-[#1C6DD0]"
                          : "bg-[#F6F2EB] text-[#6B6258] border-transparent"
                      }`}
                    >
                      {tour.featuredInPortal ? "★ Portal" : "Feature"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSocialTour(tour)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#DF5A38]/12 hover:bg-[#DF5A38] text-[#DF5A38] hover:text-white px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Social Studio</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyFbPost(tour)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F6F2EB] hover:bg-[#EAE2D4] px-3 py-2 text-xs font-semibold text-[#1A1816] cursor-pointer"
                    >
                      {copiedId === tour.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy FB</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDuplicateTour(tour)}
                      title="Duplicate as draft"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#F6F2EB] hover:bg-[#EAE2D4] text-[#1A1816] cursor-pointer"
                    >
                      <CopyPlus className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingTour(tour)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#1A1816] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteTour(tour.id)}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                      aria-label={`Delete ${tour.titleEn}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: NOVATOUR IMPORTER */}
        {tab === "novatour" && (
          <NovatourImporterTab
            onImported={(tour) => {
              setTours((prev) => [tour, ...prev]);
            }}
            onOpenSocialStudio={(tour) => setSocialTour(tour)}
          />
        )}

        {/* TAB 3: SUPERCHARGED LEADS CRM */}
        {tab === "leads" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["all", "new", "contacted", "confirmed", "archived"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLeadStatusFilter(st)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                        leadStatusFilter === st
                          ? "bg-[#1A1816] text-white"
                          : "bg-white text-[#6B6258] border border-[#1A1816]/10"
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="search"
                  placeholder="Filter leads..."
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  className="rounded-full bg-white border border-[#1A1816]/12 px-4 py-2 text-xs shadow-modern-card"
                />
                <button
                  type="button"
                  onClick={handleExportLeadsCsv}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#1A1816]/12 px-4 py-2 text-xs font-semibold text-[#1A1816] hover:bg-[#1A1816] hover:text-white transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {filteredLeads.map((lead) => {
              const cleanPhone = lead.phone.replace(/[^0-9]/g, "");
              const waReply = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                `გამარჯობა ${lead.customerName}! ბოდიალა თრეველიდან გწერთ "${lead.tourTitle}"-ს თაობაზე (მარიამი).`
              )}`;
              const noteDraft = leadNoteDrafts[lead.id] ?? lead.operatorNotes ?? "";

              return (
                <div
                  key={lead.id}
                  className="rounded-[24px] bg-white p-5 border border-[#1A1816]/8 shadow-modern-card space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#DF5A38]/12 text-[#DF5A38] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                          {lead.source}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#1A1816]">
                          {lead.customerName} · {lead.phone}
                        </span>
                        {lead.estimatedTotalGel > 0 && (
                          <span className="font-mono text-xs font-bold text-emerald-700">
                            {lead.estimatedTotalGel.toLocaleString()}₾
                          </span>
                        )}
                        {lead.installmentBank && (
                          <span className="rounded-full bg-[#1C6DD0]/12 text-[#1C6DD0] px-2.5 py-0.5 font-mono text-[10px] font-bold">
                            🏦 {lead.installmentBank} · {lead.installmentMonths}m
                          </span>
                        )}
                      </div>
                      <div className="mt-1 font-serif text-xl font-semibold text-[#1A1816]">
                        {lead.tourTitle}
                      </div>
                      {lead.notes && (
                        <p className="mt-1 text-xs text-[#6B6258]">{lead.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={lead.status}
                        onChange={(e) =>
                          void handleUpdateLead(lead, {
                            status: e.target.value as Lead["status"],
                          })
                        }
                        className="rounded-full border border-[#1A1816]/15 bg-[#F6F2EB] px-3.5 py-2 text-xs font-semibold"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="archived">Archived</option>
                      </select>

                      <a
                        href={waReply}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white px-4 py-2 text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Reply KA</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleDeleteLead(lead.id)}
                        className="w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Operator Internal Notes */}
                  <div className="pt-2 border-t border-[#1A1816]/6 flex items-center gap-2">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) =>
                        setLeadNoteDrafts((prev) => ({ ...prev, [lead.id]: e.target.value }))
                      }
                      placeholder="Mariami's internal note (e.g., quoted Wizz Air bags, waiting deposit)..."
                      className="flex-1 rounded-xl bg-[#FAF7F2] border border-[#1A1816]/10 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateLead(lead, { operatorNotes: noteDraft })
                      }
                      className="rounded-xl bg-[#1A1816] text-white px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: DAILY PHOTOS & SETTINGS */}
        {tab === "daily" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-[28px] bg-white p-6 border border-[#1A1816]/8 shadow-modern-card">
                <h3 className="font-serif text-2xl font-semibold text-[#1A1816]">
                  Add #დღისფოტობოდიალასგან Postcard
                </h3>
                <form
                  onSubmit={handleAddDailyPhoto}
                  className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <input
                    required
                    type="text"
                    placeholder="Title (EN) e.g. Hallstatt, Austria"
                    value={newPhoto.titleEn}
                    onChange={(e) =>
                      setNewPhoto((p) => ({ ...p, titleEn: e.target.value }))
                    }
                    className="rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Title (KA) e.g. ჰალშტატი, ავსტრია"
                    value={newPhoto.titleKa}
                    onChange={(e) =>
                      setNewPhoto((p) => ({ ...p, titleKa: e.target.value }))
                    }
                    className="rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Location e.g. Salzkammergut · Austria"
                    value={newPhoto.locationEn}
                    onChange={(e) =>
                      setNewPhoto((p) => ({ ...p, locationEn: e.target.value }))
                    }
                    className="rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Linked Country (e.g. Austria)"
                    value={newPhoto.linkedCountry}
                    onChange={(e) =>
                      setNewPhoto((p) => ({ ...p, linkedCountry: e.target.value }))
                    }
                    className="rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Image URL"
                    value={newPhoto.imageUrl}
                    onChange={(e) =>
                      setNewPhoto((p) => ({ ...p, imageUrl: e.target.value }))
                    }
                    className="sm:col-span-2 rounded-xl border border-[#1A1816]/15 px-3.5 py-2 font-mono text-xs"
                  />
                  <textarea
                    rows={2}
                    placeholder="Caption / Note"
                    value={newPhoto.captionKa}
                    onChange={(e) =>
                      setNewPhoto((p) => ({ ...p, captionKa: e.target.value }))
                    }
                    className="sm:col-span-2 rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 rounded-full bg-[#DF5A38] text-white py-2.5 text-xs font-semibold cursor-pointer"
                  >
                    Add Daily Photo
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {photos.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-white p-3.5 border border-[#1A1816]/8 shadow-modern-card flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.imageUrl}
                        alt={p.titleEn}
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-serif text-lg font-semibold truncate">
                          {p.titleEn}
                        </div>
                        <div className="font-mono text-[10px] text-[#6B6258] truncate">
                          {p.locationEn}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(p.id)}
                      className="w-8 h-8 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[28px] bg-white p-6 border border-[#1A1816]/8 shadow-modern-card">
                <div className="flex items-center gap-2 mb-4">
                  <Settings className="w-4 h-4 text-[#DF5A38]" />
                  <h3 className="font-serif text-2xl font-semibold">Agency Settings</h3>
                </div>
                <form onSubmit={handleSaveSettings} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#6B6258] mb-1">
                      WhatsApp Phone
                    </label>
                    <input
                      type="text"
                      value={settings.whatsappPhone}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, whatsappPhone: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#6B6258] mb-1">
                      Default Markup (GEL)
                    </label>
                    <input
                      type="number"
                      value={settings.defaultMarkupGel}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          defaultMarkupGel: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#6B6258] mb-1">
                        EUR Rate (GEL)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={settings.eurRate}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, eurRate: Number(e.target.value) }))
                        }
                        className="w-full rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#6B6258] mb-1">
                        USD Rate (GEL)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={settings.usdRate}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, usdRate: Number(e.target.value) }))
                        }
                        className="w-full rounded-xl border border-[#1A1816]/15 px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-full bg-[#1A1816] hover:bg-[#DF5A38] text-white py-3 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {settingsSaved ? "Settings Saved ✓" : "Save Settings"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      {editingTour !== null && (
        <TourEditorModal
          tour={editingTour}
          onClose={() => setEditingTour(null)}
          onSave={handleSaveTour}
        />
      )}

      {socialTour && (
        <SocialCardGeneratorModal
          tour={socialTour}
          settings={settings}
          onClose={() => setSocialTour(null)}
        />
      )}
    </div>
  );
}
