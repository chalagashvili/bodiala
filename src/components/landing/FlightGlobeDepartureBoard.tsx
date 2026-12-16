import { lazy, Suspense, useRef, useEffect, useState } from "react";
import { Photo } from "@/components/ui/Photo";
import { ArrowUpRight } from "lucide-react";
import type {
  PublicSettings as AgencySettings,
  PublicTour as Tour,
  TravelerMode,
  DepartureAirport,
} from "@/types/tour";
import { formatMoney, useClientPrefs, type PreferredAirport } from "@/lib/clientStore";
import { quote } from "@/lib/pricing";
import { airports, cover, duration } from "@/lib/i18n";

const Globe = lazy(() => import("./FlightGlobe"));

function RouteGlobe(props: { tour: Tour; airport: DepartureAirport; selection: number }) {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setNear(true);
        }
      },
      { rootMargin: "1200px 0px" },
    );
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const placeholder = <div className="globe-silhouette" aria-hidden="true" />;
  return (
    <div ref={host} className="globe-slot">
      {near ? (
        <Suspense fallback={placeholder}>
          <Globe {...props} />
        </Suspense>
      ) : (
        placeholder
      )}
    </div>
  );
}

export function FlightGlobeDepartureBoard({
  tours,
  settings,
  filter,
  compact = false,
  mode = "friends4",
  month = "",
}: {
  tours: Tour[];
  settings: AgencySettings;
  filter?: PreferredAirport;
  compact?: boolean;
  mode?: TravelerMode;
  month?: string;
}) {
  const { lang, currency, preferredAirport } = useClientPrefs();
  const ka = lang === "ka";
  const [choice, setChoice] = useState<PreferredAirport>();
  const [selected, setSelected] = useState("");
  const [selection, setSelection] = useState(0);
  const area = filter ?? choice ?? preferredAirport;
  const visible = tours.filter((t) => area === "ALL" || t.departureAirports.includes(area));
  const active = visible.find((t) => t.id === selected) || visible[0];
  const airport = area === "ALL" ? active?.departureAirports[0] || "TBS" : area;
  const monthFor = (t: Tour) =>
    Math.max(
      0,
      t.monthlyPrices.findIndex((m) => m.month.slice(0, 7) === month),
    );
  if (!tours.length) return null;
  return (
    <section id="routes" className={compact ? "routes compact" : "routes section"}>
      <div className={compact ? "" : "wrap"}>
        {!compact && (
          <div className="section-head">
            <h2 className="section-title">{ka ? "საიდან მიფრინავ?" : "Where are you flying from?"}</h2>
            <div className="choices">
              {(["ALL", "TBS", "KUT"] as const).map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    setChoice(item);
                    setSelected("");
                    setSelection((x) => x + 1);
                  }}
                  aria-pressed={area === item}
                >
                  {airports[lang][item]}
                </button>
              ))}
            </div>
          </div>
        )}
        {active ? (
          <div className="route-grid">
            <RouteGlobe tour={active} airport={airport} selection={selection} />
            <div className="route-panel">
              <div className="route-heading" aria-live="polite">
                <Photo sizes="80px" width="86" height="78" loading="lazy" src={cover(active)} alt="" />
                <div>
                  <small>
                    {airports[lang][airport]} · {active.flightInfo.airline}
                  </small>
                  <h3>{ka ? active.titleKa : active.titleEn}</h3>
                </div>
                <a
                  className="icon-btn"
                  href={`/tours/${active.slug}?mode=${mode}&month=${encodeURIComponent(active.monthlyPrices[monthFor(active)]?.month || "")}`}
                  aria-label={ka ? "ტურის ნახვა" : "View tour"}
                >
                  <ArrowUpRight />
                </a>
              </div>
              <div className="route-list" role="group" aria-label={ka ? "მიმართულებები" : "Destinations"}>
                {visible.map((t) => (
                  <button
                    key={t.id}
                    aria-pressed={active.id === t.id}
                    onClick={() => {
                      setSelected(t.id);
                      setSelection((x) => x + 1);
                    }}
                  >
                    <span>
                      {ka ? t.destinationCityKa : t.destinationCityEn}
                      <small>{duration(t, lang)}</small>
                    </span>
                    <strong>
                      {formatMoney(quote(t, mode, 0, monthFor(t)).perPerson, currency, settings)}
                    </strong>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p>{ka ? "ამ ქალაქიდან ტური ჯერ არ გვაქვს." : "No tours from this airport yet."}</p>
        )}
      </div>
    </section>
  );
}
