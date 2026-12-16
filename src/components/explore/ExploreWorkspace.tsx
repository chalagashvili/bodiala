import { Photo } from "@/components/ui/Photo";
import { useState, useEffect, useRef, type SyntheticEvent } from "react";
import { Search, Globe2, LayoutGrid, Link2, SlidersHorizontal, X } from "lucide-react";
import type { AiSearchResponse, PublicTour as Tour } from "@/types/tour";
import { PublicPage, type PageProps } from "@/components/layout/PublicPage";
import { Modal } from "@/components/layout/Modal";
import { FlightGlobeDepartureBoard } from "@/components/landing/FlightGlobeDepartureBoard";
import { clearCompareIds, formatMoney, useClientPrefs } from "@/lib/clientStore";
import { cover, duration, groupNames, meals, airports, months } from "@/lib/i18n";
import { quote } from "@/lib/pricing";
import { FilterSidebarRail, type Filters } from "./FilterSidebarRail";
import { EditorialTourCard } from "./EditorialTourCard";

type Props = PageProps & { search: string };
export function ExplorePage(props: Props) {
  return (
    <PublicPage {...props}>
      <ExploreWorkspace {...props} />
    </PublicPage>
  );
}

const vibes = {
  all: ["ყველა", "All"],
  friends4: ["4 მეგობარი", "4 friends"],
  "beach-ai": ["ზღვა", "Seaside"],
  family: ["ოჯახთან ერთად", "Family trips"],
  "multi-city": ["რამდენიმე ქალაქი", "Multi-city"],
  flash: ["აქციები", "Special offers"],
  tbs: ["თბილისიდან", "From Tbilisi"],
  kut: ["ქუთაისიდან", "From Kutaisi"],
};
type Vibe = keyof typeof vibes;
function matchesVibe(t: Tour, v: Vibe) {
  return {
    all: true,
    friends4: t.flags.isFourFriendsDeal,
    "beach-ai": t.category === "beach-all-inclusive",
    family: t.flags.isFamilySpecial,
    "multi-city": t.flags.isMultiCity,
    flash: t.flags.isFlashDeal,
    tbs: t.departureAirports.includes("TBS"),
    kut: t.departureAirports.includes("KUT"),
  }[v];
}
function ExploreWorkspace({ tours, settings, search }: Props) {
  const { lang, currency, compareIds, preferredAirport } = useClientPrefs();
  const ka = lang === "ka";
  const initial = new URLSearchParams(search);
  const initialVibe = initial.get("vibe") || "all";
  const limit = Math.max(
    3500,
    ...tours.map(
      (t) =>
        Math.ceil(
          Math.max(t.groupPricing.solo, t.pricePerPersonGel, ...t.monthlyPrices.map((m) => m.priceGel)) / 500,
        ) * 500,
    ),
  );
  const defaults: Filters = {
    min: 0,
    max: limit,
    mode: "friends4",
    airport: "ALL",
    meal: "ALL",
    days: "",
    month: "",
    stars: 0,
  };
  const [vibe, setVibe] = useState<Vibe>(Object.hasOwn(vibes, initialVibe) ? (initialVibe as Vibe) : "all");
  const [filters, setFilters] = useState<Filters>(() => {
    const f = { ...defaults };
    const mode = initial.get("mode") || "",
      meal = initial.get("meal") || "",
      ap = initial.get("airport") || "",
      days = initial.get("days") || "";
    if (Object.hasOwn(groupNames.ka, mode)) f.mode = mode as Filters["mode"];
    if (Object.hasOwn(airports.ka, ap)) f.airport = ap as Filters["airport"];
    if (Object.hasOwn(meals.ka, meal)) f.meal = meal as Filters["meal"];
    if (["3-4", "5-7", "8+"].includes(days)) f.days = days;
    f.month = initial.get("month") || "";
    f.stars = [3, 4, 5].includes(Number(initial.get("stars"))) ? Number(initial.get("stars")) : 0;
    f.max = Math.min(limit, Math.max(0, Number(initial.get("max") ?? limit) || 0));
    f.min = Math.min(f.max, Math.max(0, Number(initial.get("min")) || 0));
    return f;
  });
  const [input, setInput] = useState(initial.get("q") || "");
  const [query, setQuery] = useState(input);
  const [reply, setReply] = useState<AiSearchResponse | null>(null);
  const [loading, setLoading] = useState(!!input);
  const [error, setError] = useState(false);
  const [map, setMap] = useState(initial.get("view") === "map");
  const [copied, setCopied] = useState("");
  const [panel, setPanel] = useState<"filters" | "compare" | "brief" | null>(null);
  const [sent, setSent] = useState<"sending" | "done" | "error" | null>(null);
  const [airportSet, setAirportSet] = useState(
    initial.has("airport") || !!initial.get("q") || ["tbs", "kut"].includes(vibe),
  );
  const f = airportSet ? filters : { ...filters, airport: preferredAirport };
  const request = useRef<AbortController | null>(null);
  const change = (v: Partial<Filters>) => {
    if (v.airport) setAirportSet(true);
    setFilters((prev) => ({ ...prev, ...v }));
  };
  function clear() {
    request.current?.abort();
    setReply(null);
    setInput("");
    setQuery("");
    setLoading(false);
    setError(false);
    setFilters(defaults);
    setAirportSet(true);
    setVibe("all");
  }
  async function searchTours(text: string, restore = false) {
    request.current?.abort();
    if (!text.trim()) {
      clear();
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setQuery(text.trim());
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/ai-search", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: text.trim() }),
      });
      if (!res.ok) throw Error();
      const data = (await res.json()) as AiSearchResponse;
      if (controller.signal.aborted) return;
      setReply(data);
      if (!restore) {
        const p = data.parsedIntent;
        const monthIndex = months.en.findIndex((m) => m.toLowerCase() === p.month?.toLowerCase()) + 1;
        const month = tours
          .flatMap((t) => t.monthlyPrices)
          .find((m) => Number(m.month.slice(5, 7)) === monthIndex);
        setAirportSet(true);
        setFilters({
          ...defaults,
          airport: p.departureAirport || "ALL",
          meal: p.mealPlan || "ALL",
          max: Math.min(p.maxBudgetGel || limit, limit),
          stars: p.minStars || 0,
          mode: p.travelerMode || "friends4",
          days: p.durationRange === "8-9" ? "8+" : p.durationRange || "",
          month: month?.month.slice(0, 7) || "",
        });
      }
    } catch {
      if (!controller.signal.aborted) {
        setReply(null);
        setError(true);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  useEffect(() => {
    if (input.trim()) void searchTours(input, initial.has("filters"));
    return () => request.current?.abort();
  }, []);
  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (vibe !== "all") params.set("vibe", vibe);
    if (map) params.set("view", "map");
    if (reply) params.set("filters", "1");
    for (const key of Object.keys(f) as (keyof Filters)[]) {
      if (f[key] !== defaults[key] || (key === "airport" && airportSet)) params.set(key, String(f[key]));
    }
    window.history.replaceState(null, "", "/explore" + (params.size ? "?" + params : ""));
  }, [query, vibe, map, filters, preferredAirport, airportSet, reply]);

  const results = (reply ? reply.results.map((r) => r.tour) : tours).filter((t) => {
    if (!matchesVibe(t, vibe)) return false;
    if (f.airport !== "ALL" && !t.departureAirports.includes(f.airport)) return false;
    if (f.meal !== "ALL" && t.mealPlan !== f.meal && !(f.meal === "AI" && t.mealPlan === "UAL")) return false;
    if (t.hotelStars < f.stars || (f.mode === "family2plus2" && t.flags.isAdultsOnly)) return false;
    if (
      (f.days === "3-4" && (t.days < 3 || t.days > 4)) ||
      (f.days === "5-7" && (t.days < 5 || t.days > 7)) ||
      (f.days === "8+" && t.days < 8)
    )
      return false;
    const m = t.monthlyPrices.findIndex((x) => x.month.slice(0, 7) === f.month);
    if (f.month && m < 0) return false;
    const price = quote(t, f.mode, 0, Math.max(m, 0)).perPerson;
    return price >= f.min && price <= f.max;
  });
  const compared = tours.filter((t) => compareIds.includes(t.id));
  const filterPanel = (
    <FilterSidebarRail
      tours={tours}
      settings={settings}
      limit={limit}
      value={f}
      change={change}
      reset={clear}
    />
  );
  const wa = `https://wa.me/${settings.whatsappPhone.replace(/\D/g, "")}?text=${encodeURIComponent([ka ? "გამარჯობა, მარიამ! ტურის შერჩევაში დამეხმარები?" : "Hi Mariami, can you help me plan a trip?", query, groupNames[lang][f.mode]].join(" "))}`;
  const showBrief = () => {
    setSent(null);
    setPanel("brief");
  };
  const briefText = ka ? "ინდივიდუალური ტური" : "Custom trip";
  async function book(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setSent("sending");
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const r = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          source: "ai_brief",
          tourTitle: (briefText + " " + query).slice(0, 200),
          estimatedTotalGel: f.max,
          travelerMode: f.mode,
          preferredMonth: f.month,
        }),
      });
      setSent(r.ok ? "done" : "error");
    } catch {
      setSent("error");
    }
  }
  return (
    <div className="wrap explorer">
      <h1 className="section-title">{ka ? "ყველა ტური" : "All tours"}</h1>
      <form
        className="search-box"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void searchTours(input);
        }}
      >
        <Search size={22} />
        <input
          type="search"
          maxLength={400}
          aria-label={ka ? "ტურის ძიება" : "Search tours"}
          placeholder={ka ? "იტალია აპრილში" : "Try Italy in April"}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (!e.target.value && query) clear();
          }}
        />
        {query && (
          <button
            type="button"
            className="icon-btn"
            aria-label={ka ? "გასუფთავება" : "Clear search"}
            onClick={clear}
          >
            <X size={19} />
          </button>
        )}
        <button className="action" disabled={loading}>
          {loading ? (ka ? "ვეძებ…" : "Searching…") : ka ? "ძებნა" : "Search"}
        </button>
      </form>
      {error && <p role="alert">{ka ? "ძიება ვერ მოხერხდა. სცადე ხელახლა." : "Search failed. Try again."}</p>}
      <div className="topics">
        {(Object.keys(vibes) as Vibe[]).map((v) => (
          <button key={v} aria-pressed={vibe === v} onClick={() => setVibe(v)}>
            {vibes[v][ka ? 0 : 1]}
          </button>
        ))}
      </div>
      <div className="result-tools">
        <button className="quiet mobile-filter" onClick={() => setPanel("filters")}>
          <SlidersHorizontal size={17} />
          {ka ? "ფილტრები" : "Filters"}
        </button>
        <span aria-live="polite">
          {loading ? "…" : `${results.length} ${ka ? "ტური" : results.length === 1 ? "tour" : "tours"}`}
        </span>
        <button
          className="icon-btn"
          title={ka ? "ბმულის კოპირება" : "Copy link"}
          aria-label={ka ? "ბმულის კოპირება" : "Copy link"}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.href);
              setCopied(ka ? "ბმული დაკოპირდა" : "Copied");
            } catch {
              setCopied(ka ? "ბმული ვერ დაკოპირდა" : "Copy failed");
            }
            window.setTimeout(() => setCopied(""), 2000);
          }}
        >
          <Link2 size={19} />
        </button>
        <div className="choices">
          <button aria-pressed={!map} aria-label={ka ? "სია" : "List"} onClick={() => setMap(false)}>
            <LayoutGrid size={17} />
            <span>{ka ? "სია" : "List"}</span>
          </button>
          <button aria-pressed={map} aria-label={ka ? "რუკა" : "Map"} onClick={() => setMap(true)}>
            <Globe2 size={18} />
            <span>{ka ? "რუკა" : "Map"}</span>
          </button>
        </div>
      </div>
      {copied && <p role="status">{copied}</p>}
      <div className="result-layout">
        <div className="filter-desktop">{filterPanel}</div>
        <div className="results" aria-busy={loading}>
          {!results.length ? (
            <div className="empty stack">
              <h2>{ka ? "ასეთი ტური ვერ მოიძებნა" : "No matching tours"}</h2>
              <p>
                {ka
                  ? "შეცვალე ფილტრები ან მოგვწერე, სად და როდის გინდა წასვლა."
                  : "Change your filters or tell us where and when you’d like to go."}
              </p>
              <button className="action" onClick={showBrief}>
                {briefText}
              </button>
              <button className="quiet" onClick={clear}>
                {ka ? "ფილტრების გასუფთავება" : "Clear filters"}
              </button>
            </div>
          ) : map ? (
            <FlightGlobeDepartureBoard
              compact
              mode={f.mode}
              month={f.month}
              filter={f.airport}
              tours={results}
              settings={settings}
            />
          ) : (
            <div className="catalog-grid">
              {results.map((t, i) => (
                <EditorialTourCard
                  priority={i === 0}
                  key={t.id}
                  tour={t}
                  settings={settings}
                  mode={f.mode}
                  month={f.month}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="trip-help">
        <button className="inline-link" onClick={showBrief}>
          {briefText}
        </button>
        <a className="quiet" href={wa}>
          {ka ? "მიწერე მარიამს WhatsApp-ზე" : "Ask Mariami on WhatsApp"}
        </a>
      </div>
      {!!compared.length && (
        <button className="action secondary compare-btn" onClick={() => setPanel("compare")}>
          {ka ? "შედარება" : "Compare"} ({compared.length}/3)
        </button>
      )}
      {panel === "filters" && (
        <Modal title={ka ? "ტურის შერჩევა" : "Narrow your search"} close={() => setPanel(null)}>
          {filterPanel}
          <button className="action apply" onClick={() => setPanel(null)}>
            {ka ? "შედეგების ნახვა" : "View results"} ({results.length})
          </button>
        </Modal>
      )}
      {panel === "compare" && (
        <Modal
          className="compare"
          title={ka ? "ტურების შედარება" : "Compare tours"}
          close={() => setPanel(null)}
        >
          <div className="compare-items">
            {compared.map((t) => (
              <a key={t.id} href={`/tours/${t.slug}`}>
                <Photo sizes="260px" loading="lazy" src={cover(t)} alt="" />
                <strong>{ka ? t.titleKa : t.titleEn}</strong>
                <p>
                  {formatMoney(quote(t, "friends4").perPerson, currency, settings)} ·{" "}
                  {ka ? "ერთ ადამიანზე" : "per person"}
                </p>
                <p>{t.flightInfo.outboundRoute}</p>
                <p>
                  {duration(t, lang)} · {t.hotelStars}★
                </p>
                <p>{meals[lang][t.mealPlan]}</p>
                <p>Booking.com · {t.bookingRating}/10</p>
                <p>
                  {ka ? "ბარგი" : "Baggage"} · {t.flightInfo.checkedKg} + {t.flightInfo.carryOnKg}{" "}
                  {ka ? "კგ" : "kg"}
                </p>
              </a>
            ))}
          </div>
          <button
            className="quiet"
            onClick={() => {
              clearCompareIds();
              setPanel(null);
            }}
          >
            {ka ? "სიის გასუფთავება" : "Clear list"}
          </button>
        </Modal>
      )}
      {panel === "brief" && (
        <Modal title={briefText} close={() => setPanel(null)}>
          {sent === "done" ? (
            <p>
              {ka ? "მოთხოვნა გაიგზავნა. მარიამი დაგიკავშირდება." : "Request sent. Mariami will contact you."}
            </p>
          ) : (
            <form className="stack" onSubmit={book}>
              <label>
                {ka ? "სახელი" : "Name"}
                <input required name="customerName" autoComplete="name" maxLength={120} />
              </label>
              <label>
                {ka ? "ტელეფონი" : "Phone"}
                <input required name="phone" type="tel" autoComplete="tel" minLength={4} />
              </label>
              <label>
                {ka ? "მიმართულება, თარიღები და ბიუჯეტი" : "Destination, dates and budget"}
                <textarea rows={4} name="notes" defaultValue={query} maxLength={1000} />
              </label>
              {sent === "error" && (
                <p role="alert">
                  {ka ? "გაგზავნა ვერ მოხერხდა. სცადე ხელახლა." : "Couldn’t send. Please retry."}
                </p>
              )}
              <button className="action" disabled={sent === "sending"}>
                {ka ? "მოთხოვნის გაგზავნა" : "Send request"}
              </button>
            </form>
          )}
          <a href={wa} className="quiet">
            WhatsApp
          </a>
        </Modal>
      )}
    </div>
  );
}
