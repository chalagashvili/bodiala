import { type SyntheticEvent, useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Link2,
  Map as MapIcon,
  LayoutGrid,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type {
  AgencySettings,
  AiSearchResponse,
  DepartureAirport,
  MealPlan,
  Tour,
  TravelerMode,
} from "@/types/tour";
import {
  clearCompareIds,
  formatMoney,
  useClientPrefs,
} from "@/lib/clientStore";
import { EditorialTourCard } from "@/components/explore/EditorialTourCard";
import { FilterSidebarRail } from "@/components/explore/FilterSidebarRail";

interface ExploreWorkspaceProps {
  initialTours: Tour[];
  settings: AgencySettings;
  initialQuery?: string;
  initialVibe?: string;
}

type VibeId =
  | "all"
  | "friends4"
  | "beach-ai"
  | "family"
  | "multi-city"
  | "tbs"
  | "kut"
  | "flash";

export function ExploreWorkspace({
  initialTours,
  settings,
  initialQuery = "",
  initialVibe = "all",
}: ExploreWorkspaceProps) {
  const prefs = useClientPrefs();
  const [query, setQuery] = useState(initialQuery);
  const [aiResponse, setAiResponse] = useState<AiSearchResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [vibe, setVibe] = useState<VibeId>((initialVibe as VibeId) || "all");
  const [minBudget, setMinBudget] = useState(400);
  const [maxBudget, setMaxBudget] = useState(3500);
  const [travelerMode, setTravelerMode] = useState<TravelerMode>("friends4");
  const [mealPlan, setMealPlan] = useState<MealPlan | "ALL">("ALL");
  const [airport, setAirport] = useState<DepartureAirport | "ALL">("ALL");
  const [duration, setDuration] = useState<"ALL" | "3-4" | "5-7" | "8-9">("ALL");
  const [minStars, setMinStars] = useState(0);
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [linkCopied, setLinkCopied] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [briefModalOpen, setBriefModalOpen] = useState(false);
  const [briefSent, setBriefSent] = useState(false);
  const [briefForm, setBriefForm] = useState({
    customerName: "",
    phone: "",
    notes: initialQuery || "",
  });

  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };

  const executeAiSearch = async (text: string) => {
    const clean = text.trim();
    if (!clean) {
      setAiResponse(null);
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: clean }),
      });
      if (res.ok) {
        const data = (await res.json()) as AiSearchResponse;
        setAiResponse(data);
        if (data.parsedIntent.travelerMode) {
          setTravelerMode(data.parsedIntent.travelerMode);
        }
        if (data.parsedIntent.departureAirport) {
          setAirport(data.parsedIntent.departureAirport);
        }
        if (data.parsedIntent.mealPlan) {
          setMealPlan(data.parsedIntent.mealPlan);
        }
        if (data.parsedIntent.maxBudgetGel && data.parsedIntent.maxBudgetGel <= 3500) {
          setMaxBudget(Math.max(500, data.parsedIntent.maxBudgetGel));
        }
      }
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery.trim()) {
      void executeAiSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (vibe !== "all") params.set("vibe", vibe);
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [query, vibe]);

  const handleCopyShareLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore clipboard restrictions
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2000);
  };

  const resetAllFilters = () => {
    setQuery("");
    setAiResponse(null);
    setVibe("all");
    setMinBudget(400);
    setMaxBudget(3500);
    setTravelerMode("friends4");
    setMealPlan("ALL");
    setAirport("ALL");
    setDuration("ALL");
    setMinStars(0);
  };

  const filteredItems = useMemo(() => {
    const scoredList = aiResponse
      ? aiResponse.results
      : initialTours.map((tour) => ({
          tour,
          matchScore: undefined as number | undefined,
          matchReasonEn: "",
          matchReasonKa: "",
        }));

    return scoredList.filter(({ tour, matchScore }) => {
      if (aiResponse && typeof matchScore === "number" && matchScore < 45) {
        return false;
      }
      if (tour.pricePerPersonGel < minBudget || tour.pricePerPersonGel > maxBudget) {
        return false;
      }
      if (mealPlan !== "ALL" && tour.mealPlan !== mealPlan) return false;
      if (airport !== "ALL" && !tour.departureAirports.includes(airport)) return false;
      if (minStars > 0 && tour.hotelStars < minStars) return false;
      if (duration === "3-4" && (tour.days < 3 || tour.days > 4)) return false;
      if (duration === "5-7" && (tour.days < 5 || tour.days > 7)) return false;
      if (duration === "8-9" && tour.days < 8) return false;

      if (vibe === "friends4" && !tour.flags.isFourFriendsDeal) return false;
      if (vibe === "beach-ai" && tour.category !== "beach-all-inclusive") return false;
      if (vibe === "family" && !tour.flags.isFamilySpecial) return false;
      if (vibe === "multi-city" && !tour.flags.isMultiCity) return false;
      if (vibe === "tbs" && !tour.departureAirports.includes("TBS")) return false;
      if (vibe === "kut" && !tour.departureAirports.includes("KUT")) return false;
      if (vibe === "flash" && !tour.flags.isFlashDeal) return false;

      return true;
    });
  }, [
    aiResponse,
    initialTours,
    minBudget,
    maxBudget,
    mealPlan,
    airport,
    minStars,
    duration,
    vibe,
  ]);

  const comparedTours = useMemo(
    () => initialTours.filter((t) => prefs.compareIds.includes(t.id)),
    [initialTours, prefs.compareIds]
  );

  const handleSubmitBrief = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tourId: null,
        tourTitle: `Custom AI Brief: ${(query || "Bespoke Trip").slice(0, 60)}`,
        customerName: briefForm.customerName,
        phone: briefForm.phone,
        travelerMode,
        estimatedTotalGel: maxBudget,
        notes: briefForm.notes || query,
        source: "ai_brief",
      }),
    });
    if (res.ok) {
      setBriefSent(true);
    }
  };

  const cleanWa = settings.whatsappPhone.replace(/[^0-9]/g, "");
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hello Mariami! I'm exploring Bodiala Travel (${query || "curated tours"}, mode: ${travelerMode}).`
  )}`;

  const vibePills: Array<{ id: VibeId; labelEn: string; labelKa: string }> = [
    { id: "all", labelEn: "All", labelKa: "ყველა" },
    { id: "friends4", labelEn: "4 Friends Deals", labelKa: "4 მეგობრის აქცია" },
    { id: "beach-ai", labelEn: "Beach 5★ All-Inclusive", labelKa: "5★ All-Inclusive ზღვა" },
    { id: "family", labelEn: "Family + Disneyland", labelKa: "ოჯახი + Disneyland" },
    { id: "multi-city", labelEn: "Multi-City Rail", labelKa: "მულტი-ქალაქი" },
    { id: "tbs", labelEn: "Direct from TBS", labelKa: "თბილისიდან (TBS)" },
    { id: "kut", labelEn: "Direct from KUT", labelKa: "ქუთაისიდან (KUT)" },
    { id: "flash", labelEn: "Hot Flash Deals", labelKa: "ცხელი აქციები" },
  ];

  return (
    <div className="mx-auto max-w-[1380px] px-4 pt-6 pb-28">
      {/* Top Sculptural AI Concierge Studio Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void executeAiSearch(query);
        }}
        className="mx-auto max-w-[920px]"
      >
        <div className="rounded-[28px] bg-white border border-[#1A1816]/8 p-2.5 pl-6 shadow-modern-dock flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              prefs.lang === "ka"
                ? 'უთხარი Bodiala AI-ს შენი სურვილი — მაგ: "4 მეგობარი აპრილში იტალიაში 1300₾-მდე"'
                : 'Tell Bodiala AI your vibe — "4 friends want a sunny Euro multi-city trip in April from Kutaisi, around 1,300₾"'
            }
            className="w-full bg-transparent font-serif text-[18px] sm:text-[21px] text-[#1A1816] placeholder:text-[#6B6258]/75 focus:outline-none py-2"
          />
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {aiResponse && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="rounded-full bg-[#F6F2EB] px-3 py-2 text-xs font-semibold text-[#6B6258] hover:text-[#1A1816] cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              disabled={aiLoading}
              className="inline-flex items-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] disabled:opacity-60 text-white px-6 py-3 text-sm font-semibold shadow-[0_12px_28px_-6px_rgba(223,90,56,0.55)] transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {aiLoading
                  ? prefs.lang === "ka"
                    ? "ვეძებ..."
                    : "Curating..."
                  : prefs.lang === "ka"
                    ? "მოძებნე"
                    : "Curate"}
              </span>
            </button>
          </div>
        </div>

        {/* Parsed AI Semantic Chips */}
        {aiResponse && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="font-mono text-[11px] font-semibold text-[#6B6258]">
              {prefs.lang === "ka"
                ? aiResponse.parsedIntent.summaryKa
                : aiResponse.parsedIntent.summaryEn}
            </span>
            {aiResponse.parsedIntent.destinations.map((d) => (
              <span
                key={d}
                className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#1C6DD0] shadow-modern-card border border-[#1C6DD0]/20"
              >
                📍 {d}
              </span>
            ))}
            {aiResponse.parsedIntent.maxBudgetGel && (
              <span className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#DF5A38] shadow-modern-card border border-[#DF5A38]/20">
                💰 ≤ {aiResponse.parsedIntent.maxBudgetGel.toLocaleString()}₾
              </span>
            )}
            {aiResponse.parsedIntent.vibes.map((v) => (
              <span
                key={v}
                className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#1A1816] shadow-modern-card"
              >
                ✦ {v}
              </span>
            ))}
          </div>
        )}
      </form>

      {/* Tactile Vibe Pills Strip */}
      <div className="mt-7 flex items-center justify-start lg:justify-center gap-2 overflow-x-auto pb-2">
        {vibePills.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setVibe(p.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold border transition-all cursor-pointer ${
              vibe === p.id
                ? "bg-[#DF5A38] border-[#DF5A38] text-white shadow-[0_10px_24px_-6px_rgba(223,90,56,0.5)]"
                : "bg-white/92 border-[#1A1816]/8 text-[#6B6258] hover:text-[#1A1816] shadow-modern-card"
            }`}
          >
            {prefs.lang === "ka" ? p.labelKa : p.labelEn}
          </button>
        ))}
      </div>

      {/* Results Header Bar */}
      <div className="mt-6 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold shadow-modern-card border border-[#1A1816]/10"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>
          <span className="font-mono text-xs font-semibold text-[#6B6258]">
            {filteredItems.length}{" "}
            {prefs.lang === "ka" ? "შერჩეული საგზური" : "curated packages"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[#1A1816] border border-[#1A1816]/8 shadow-modern-card hover:text-[#DF5A38] cursor-pointer"
          >
            {linkCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>{prefs.lang === "ka" ? "ბმული კოპირებულია" : "Copied Link"}</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {prefs.lang === "ka" ? "გააზიარე ფილტრი" : "Share Search"}
                </span>
              </>
            )}
          </button>

          <div className="inline-flex items-center gap-1 rounded-full bg-white p-1 border border-[#1A1816]/8 shadow-modern-card">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              viewMode === "grid"
                ? "bg-[#1A1816] text-white"
                : "text-[#6B6258] hover:text-[#1A1816]"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{prefs.lang === "ka" ? "ბარათები" : "Cards"}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              viewMode === "map"
                ? "bg-[#1A1816] text-white"
                : "text-[#6B6258] hover:text-[#1A1816]"
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{prefs.lang === "ka" ? "მარშრუტების რუკა" : "Route Map"}</span>
          </button>
        </div>
        </div>
      </div>

      {/* Main Split Workspace: Left Filter Rail + Right Grid/Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div
          className={`lg:col-span-3 lg:sticky lg:top-20 ${
            mobileFiltersOpen ? "block" : "hidden lg:block"
          }`}
        >
          <FilterSidebarRail
            allTours={initialTours}
            settings={settings}
            minBudget={minBudget}
            maxBudget={maxBudget}
            onBudgetChange={(min, max) => {
              setMinBudget(min);
              setMaxBudget(max);
            }}
            travelerMode={travelerMode}
            onTravelerModeChange={setTravelerMode}
            mealPlan={mealPlan}
            onMealPlanChange={setMealPlan}
            airport={airport}
            onAirportChange={setAirport}
            duration={duration}
            onDurationChange={setDuration}
            minStars={minStars}
            onMinStarsChange={setMinStars}
            onReset={resetAllFilters}
          />
        </div>

        <div className="lg:col-span-9">
          {filteredItems.length === 0 ? (
            <div className="rounded-[28px] bg-white p-10 text-center shadow-modern-dock border border-[#1A1816]/8">
              <h3 className="font-serif text-3xl font-semibold text-[#1A1816]">
                {prefs.lang === "ka"
                  ? "ზუსტი დამთხვევა ვერ მოიძებნა — შევქმნათ ინდივიდუალური ტური!"
                  : "No exact off-the-shelf match — let Mariami curate it!"}
              </h3>
              <p className="mt-2 text-sm text-[#6B6258] max-w-md mx-auto">
                {prefs.lang === "ka"
                  ? "შეცვალეთ ფილტრები ან გაგზავნეთ თქვენი AI მოთხოვნა პირდაპირ მარიამთან."
                  : "Reset your filters or send this exact criteria to Bodiala Travel for live operator pricing."}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="rounded-full bg-[#F6F2EB] px-5 py-2.5 text-xs font-semibold text-[#1A1816] cursor-pointer"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => setBriefModalOpen(true)}
                  className="rounded-full bg-[#DF5A38] text-white px-5 py-2.5 text-xs font-semibold shadow-sm cursor-pointer"
                >
                  Send Custom AI Brief
                </button>
              </div>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredItems.map(({ tour, matchScore, matchReasonEn, matchReasonKa }) => (
                <EditorialTourCard
                  key={tour.id}
                  tour={tour}
                  settings={settings}
                  travelerMode={travelerMode}
                  matchScore={matchScore}
                  matchReason={
                    aiResponse
                      ? prefs.lang === "ka"
                        ? matchReasonKa
                        : matchReasonEn
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            /* Interactive Europe & Red Sea Route Map View */
            <div className="rounded-[28px] bg-white p-6 shadow-modern-dock border border-[#1A1816]/8">
              <div className="relative w-full h-[520px] rounded-2xl swiss-grid-bg overflow-hidden border border-[#1A1816]/8">
                <svg viewBox="0 0 800 460" className="w-full h-full">
                  {/* Georgia Hub Marker (approx lng 44.9, lat 41.7 mapped to 670, 235) */}
                  {filteredItems.map(({ tour }) => {
                    const x = Math.max(60, Math.min(740, ((tour.lng + 12) / 60) * 680 + 40));
                    const y = Math.max(50, Math.min(410, ((55 - tour.lat) / 32) * 340 + 45));
                    const gx = 685;
                    const gy = 210;
                    const mx = (gx + x) / 2;
                    const my = Math.min(gy, y) - 55;
                    return (
                      <g key={tour.id}>
                        <path
                          d={`M ${gx} ${gy} Q ${mx} ${my} ${x} ${y}`}
                          fill="none"
                          stroke="#DF5A38"
                          strokeWidth="1.8"
                          strokeOpacity="0.55"
                          strokeDasharray="5 5"
                        />
                        <a href={`/tours/${tour.slug}`}>
                          <circle cx={x} cy={y} r="6" fill="#1C6DD0" />
                          <rect
                            x={x - 42}
                            y={y - 34}
                            width="84"
                            height="24"
                            rx="12"
                            fill="#FFFFFF"
                            stroke="#1A1816"
                            strokeOpacity="0.14"
                          />
                          <text
                            x={x}
                            y={y - 18}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                            fill="#1A1816"
                          >
                            {tour.destinationCityEn.split("·")[0].trim().slice(0, 8)} ·{" "}
                            {tour.pricePerPersonGel}₾
                          </text>
                        </a>
                      </g>
                    );
                  })}
                  <circle cx="685" cy="210" r="8" fill="#1A1816" />
                  <text
                    x="685"
                    y="233"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                    fill="#DF5A38"
                  >
                    TBS / KUT
                  </text>
                </svg>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Deep-Espresso Bottom Action Dock (Compare + WhatsApp) */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 px-4 w-full max-w-max">
        <div className="inline-flex items-center gap-3 rounded-full bg-[#1A1816] text-white px-5 py-3 shadow-modern-pill border border-white/15">
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            disabled={comparedTours.length === 0}
            className="inline-flex items-center gap-2 text-xs font-semibold hover:text-[#F6AC96] disabled:opacity-50 cursor-pointer transition-colors"
          >
            <span>Compare</span>
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#DF5A38] text-[11px] font-bold">
              {comparedTours.length}
            </span>
            <span className="hidden sm:inline">Selected Tours</span>
          </button>

          <span className="h-4 w-px bg-white/20" />

          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300 hover:text-white transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            <span>
              {prefs.lang === "ka" ? "მიწერე მარიამს WhatsApp-ში" : "Ask Mariami on WhatsApp"}
            </span>
          </a>

          <span className="hidden sm:inline h-4 w-px bg-white/20" />

          <button
            type="button"
            onClick={() => {
              setBriefSent(false);
              setBriefModalOpen(true);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#F6AC96] hover:text-white cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Custom AI Request</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Compare Modal */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl rounded-[32px] bg-white p-6 sm:p-8 shadow-modern-dock max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#1A1816]/10 pb-4">
              <h3 className="font-serif text-2xl font-semibold text-[#1A1816]">
                Compare Selected Tours ({comparedTours.length})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => clearCompareIds()}
                  className="text-xs font-semibold text-[#6B6258] hover:text-[#DF5A38] cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  className="w-9 h-9 rounded-full bg-[#F6F2EB] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
              {comparedTours.map((tour) => (
                <div
                  key={tour.id}
                  className="rounded-2xl bg-[#F6F2EB]/65 border border-[#1A1816]/8 p-4 space-y-2.5"
                >
                  <img
                    src={tour.images[0]}
                    alt={tour.titleEn}
                    className="w-full h-36 object-cover rounded-xl"
                  />
                  <div className="font-serif text-xl font-semibold text-[#1A1816]">
                    {prefs.lang === "ka" ? tour.titleKa : tour.titleEn}
                  </div>
                  <div className="font-mono text-lg font-bold text-[#DF5A38] tabular-nums">
                    {formatMoney(tour.pricePerPersonGel, prefs.currency, rates)} / person
                  </div>
                  <div className="text-xs text-[#6B6258] space-y-1">
                    <div>Route: {tour.flightInfo.outboundRoute}</div>
                    <div>Stay: {tour.days}D / {tour.nights}N · {tour.hotelStars}★</div>
                    <div>Meal: {tour.mealPlan}</div>
                    <div>Booking: {tour.bookingRating.toFixed(1)} ★</div>
                    <div>
                      Baggage: {tour.flightInfo.checkedKg}+{tour.flightInfo.carryOnKg}kg
                    </div>
                  </div>
                  <a
                    href={`/tours/${tour.slug}`}
                    className="block text-center rounded-full bg-[#1A1816] text-white py-2 text-xs font-semibold"
                  >
                    Open Configurator
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom AI Brief Modal */}
      {briefModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[32px] bg-white p-6 sm:p-8 shadow-modern-dock">
            <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10">
              <h3 className="font-serif text-2xl font-semibold">
                {prefs.lang === "ka" ? "პერსონალური AI მოთხოვნა" : "Custom AI Trip Brief"}
              </h3>
              <button
                type="button"
                onClick={() => setBriefModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F6F2EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {briefSent ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="font-serif text-2xl font-semibold">
                  Sent directly to Mariami!
                </p>
                <p className="text-sm text-[#6B6258]">
                  Your request is logged in Bodiala Studio and ready for live operator checking.
                </p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#DF5A38] text-white px-5 py-2.5 text-xs font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  Continue on WhatsApp
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmitBrief} className="mt-4 space-y-3">
                <input
                  required
                  type="text"
                  placeholder="Your Name / სახელი"
                  value={briefForm.customerName}
                  onChange={(e) =>
                    setBriefForm((f) => ({ ...f, customerName: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#1A1816]/15 px-4 py-2.5 text-sm"
                />
                <input
                  required
                  type="tel"
                  placeholder="Phone / WhatsApp (+995 ...)"
                  value={briefForm.phone}
                  onChange={(e) =>
                    setBriefForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#1A1816]/15 px-4 py-2.5 text-sm"
                />
                <textarea
                  rows={3}
                  placeholder="Dates, destination, budget or hotel preference..."
                  value={briefForm.notes}
                  onChange={(e) =>
                    setBriefForm((f) => ({ ...f, notes: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#1A1816]/15 px-4 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-full bg-[#DF5A38] hover:bg-[#c84a29] text-white py-3 text-sm font-semibold cursor-pointer"
                >
                  Send Custom Trip Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
