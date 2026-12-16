import { Fragment, type MouseEvent, type SyntheticEvent, useEffect, useRef, useState } from "react";
import { ArrowRight, Compass, Send, Sparkles } from "lucide-react";
import type { AgencySettings, Tour } from "@/types/tour";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";
import { t } from "@/lib/i18n";

interface SolarEditorialHeroProps {
  tours: Tour[];
  settings: AgencySettings;
}

const PROMPTS_EN = [
  "4 friends in Italy this April under 1,300₾",
  "Warm 5★ all-inclusive beach from Tbilisi in Feb",
  "Paris + Disneyland for 2 adults + 2 kids",
  "Prague, Vienna & Budapest by rail from Kutaisi",
];

const PROMPTS_KA = [
  "4 მეგობარი აპრილში იტალიაში 1,300₾-მდე",
  "5★ All-Inclusive ზღვა თბილისიდან თებერვალში",
  "პარიზი + Disneyland 2 უფროსი + 2 ბავშვი",
  "პრაღა, ვენა და ბუდაპეშტი ქუთაისიდან",
];

export function SolarEditorialHero({ tours, settings }: SolarEditorialHeroProps) {
  const prefs = useClientPrefs();
  const copy = t(prefs.lang);
  const heroRef = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PROMPTS_EN.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: nx, y: ny });
  };

  const handleMouseLeave = () => setTilt({ x: 0, y: 0 });

  const handleSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const targetQuery =
      query.trim() ||
      (prefs.lang === "ka" ? PROMPTS_KA[placeholderIdx] : PROMPTS_EN[placeholderIdx]);
    window.location.href = `/explore?q=${encodeURIComponent(targetQuery)}`;
  };

  const previewSlugs = [
    "italy-4-cities-grand-tour",
    "paris-disneyland-fairytale",
    "vienna-express-499",
  ];
  const previewTours = previewSlugs
    .map((s) => tours.find((item) => item.slug === s))
    .filter((item): item is Tour => Boolean(item));

  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };
  const activePrompt =
    prefs.lang === "ka" ? PROMPTS_KA[placeholderIdx] : PROMPTS_EN[placeholderIdx];

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden pt-4 pb-16 sm:pt-8 sm:pb-24 px-4"
    >
      <div className="mx-auto max-w-[1380px]">
        {/* Editorial Kicker */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-6 sm:mb-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/85 backdrop-blur-md px-4 py-1.5 border border-[#1A1816]/8 shadow-modern-card font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-[#6B6258]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DF5A38]" />
            {copy.heroKicker}
          </span>
        </div>

        {/* Monumental Split Typography + Central Arched Mediterranean Portal + 3D Floating Artifacts */}
        <div className="relative flex flex-col items-center justify-center min-h-[430px] sm:min-h-[500px] lg:min-h-[540px]">
          {/* Typography Layer */}
          <div className="relative z-10 w-full flex flex-col items-center select-none pointer-events-none">
            <div className="w-full grid grid-cols-1 lg:grid-cols-[1fr_290px_1fr] xl:grid-cols-[1fr_340px_1fr] items-center gap-2 lg:gap-4 text-center">
              <div className="lg:text-right">
                <h1 className="font-serif font-medium tracking-[-0.025em] leading-[0.88] text-[clamp(3.1rem,6.4vw,6.1rem)] text-[#1A1816]">
                  {prefs.lang === "ka" ? "იბოდიალე" : "ROAM"}
                </h1>
              </div>
              <div className="hidden lg:block" />
              <div className="lg:text-left">
                <span className="block font-serif font-medium tracking-[-0.025em] leading-[0.88] text-[clamp(3.1rem,6.4vw,6.1rem)] text-[#1A1816]">
                  {prefs.lang === "ka" ? "თავისუფლად" : "THE"}
                </span>
              </div>
            </div>

            <div className="w-full grid grid-cols-1 lg:grid-cols-[1fr_290px_1fr] xl:grid-cols-[1fr_340px_1fr] items-center gap-2 lg:gap-4 text-center mt-2 lg:mt-4">
              <div className="lg:text-right">
                <span className="block font-serif font-medium tracking-[-0.025em] leading-[0.88] text-[clamp(3.1rem,6.4vw,6.1rem)] text-[#1A1816]">
                  {prefs.lang === "ka" ? "მზიან" : "SUNLIT"}
                </span>
              </div>
              <div className="hidden lg:block" />
              <div className="lg:text-left">
                <span className="block font-serif font-medium italic tracking-[-0.025em] leading-[0.88] text-[clamp(3.1rem,6.4vw,6.1rem)] text-[#1A1816]">
                  {prefs.lang === "ka" ? "სამყაროში" : "WORLD"}
                </span>
              </div>
            </div>
          </div>

          {/* Center Arched Mediterranean Portal (Positioned cleanly between typography on lg+) */}
          <div
            className="relative lg:absolute z-20 mt-6 lg:mt-0 w-[250px] sm:w-[290px] xl:w-[328px] aspect-[3/4.05] transition-transform duration-300 ease-out"
            style={{
              transform: `perspective(1200px) rotateY(${tilt.x * 5}deg) rotateX(${-tilt.y * 4}deg) translate3d(${tilt.x * 10}px, ${tilt.y * 8}px, 0)`,
            }}
          >
            {/* Outer Arch Frame */}
            <div className="w-full h-full rounded-t-[999px] rounded-b-[28px] p-2.5 bg-white/85 backdrop-blur-md border border-[#1A1816]/10 shadow-portal-glass">
              <div className="relative w-full h-full overflow-hidden rounded-t-[999px] rounded-b-[20px]">
                <img
                  src="/images/tours/positano-arch.jpg"
                  alt="Positano Amalfi Coast Sunlit Portal"
                  className="w-full h-full object-cover scale-[1.03] transition-transform duration-700 hover:scale-[1.08]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/35 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] bg-[#1A1816]/65 backdrop-blur-md px-2.5 py-1 rounded-full">
                    AMALFI · ITALY
                  </span>
                  <span className="font-mono text-[11px] font-semibold bg-[#DF5A38] px-2.5 py-1 rounded-full shadow-md">
                    {formatMoney(1580, prefs.currency, rates)}
                  </span>
                </div>
              </div>
            </div>

            {/* Tactile 3D Floating Artifact #1: Pastel Coral Boarding Pass */}
            <a
              href="/tours/venice-carnival-magic"
              className="group absolute -left-8 sm:-left-16 top-[36%] z-30 w-[142px] sm:w-[162px] rounded-2xl bg-gradient-to-br from-[#FAD7CC] to-[#F7C3B4] border border-white/80 p-3 text-[#1A1816] shadow-[0_18px_38px_-10px_rgba(42,31,20,0.28),0_4px_12px_rgba(223,90,56,0.2)] transition-transform duration-300 hover:scale-105"
              style={{
                transform: `rotate(-11deg) translate3d(${tilt.x * -18}px, ${tilt.y * -14}px, 32px)`,
              }}
            >
              <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-[#6B3B2E] border-b border-dashed border-[#6B3B2E]/30 pb-1">
                <span>BOARDING</span>
                <span>W6</span>
              </div>
              <div className="mt-1.5 font-mono text-[12px] sm:text-[13px] font-bold tracking-tight">
                KUT → VCE · {formatMoney(655, prefs.currency, rates)}
              </div>
              <div className="mt-1 flex items-center justify-between text-[9px] font-medium text-[#6B3B2E]">
                <span>Venice Carnival</span>
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
              </div>
            </a>

            {/* Tactile 3D Floating Artifact #2: Terracotta Wax Seal */}
            <div
              className="absolute -right-5 sm:-right-8 top-6 z-30 w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full bg-gradient-to-br from-[#DF5A38] via-[#C54829] to-[#983118] border-2 border-[#F6AC96]/60 flex items-center justify-center shadow-[0_18px_34px_-6px_rgba(152,49,24,0.45),inset_0_2px_4px_rgba(255,255,255,0.45)] transition-transform duration-300"
              style={{
                transform: `rotate(12deg) translate3d(${tilt.x * 20}px, ${tilt.y * -16}px, 40px)`,
              }}
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-white/35 flex flex-col items-center justify-center text-white text-center leading-none">
                <span className="font-mono text-[7px] tracking-[0.2em] opacity-85">EST</span>
                <span className="font-serif text-[13px] font-bold tracking-wide mt-0.5">
                  BODIALA
                </span>
                <span className="font-mono text-[6.5px] tracking-[0.18em] opacity-85 mt-0.5">
                  TBILISI
                </span>
              </div>
            </div>

            {/* Tactile 3D Floating Artifact #3: Compass + Altitude Charm */}
            <div
              className="absolute -right-8 sm:-right-14 bottom-10 z-30 flex items-center gap-2.5 rounded-full bg-white/92 backdrop-blur-xl px-3.5 py-2 border border-white shadow-[0_18px_40px_-8px_rgba(42,31,20,0.22),inset_0_1px_1px_rgba(255,255,255,1)] transition-transform duration-300"
              style={{
                transform: `translate3d(${tilt.x * 16}px, ${tilt.y * 14}px, 36px)`,
              }}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#F3DFC1] to-[#E2BA78] text-[#1A1816] shadow-inner">
                <Compass className="w-4 h-4" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="font-mono text-[10px] font-bold text-[#1A1816]">
                  ALT 10,400M
                </span>
                <span className="font-mono text-[9px] text-[#6B6258]">
                  TBS & KUT LIVE
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Lifted AI Dream-Trip Search Capsule */}
        <form
          onSubmit={handleSubmit}
          className="relative z-30 mx-auto mt-10 sm:mt-12 max-w-[740px]"
        >
          <div className="flex items-center gap-2 rounded-full bg-white/95 backdrop-blur-xl p-2 pl-5 border border-[#1A1816]/8 shadow-modern-dock focus-within:ring-2 focus-within:ring-[#DF5A38]/40 transition-shadow">
            <Sparkles className="w-5 h-5 text-[#DF5A38] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                prefs.lang === "ka"
                  ? `აღწერე საოცნებო ტური... "${activePrompt}"`
                  : `Describe your dream trip... "${activePrompt}"`
              }
              className="w-full bg-transparent text-[14px] sm:text-[15px] text-[#1A1816] placeholder:text-[#6B6258]/80 focus:outline-none py-2"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 shrink-0 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] text-white px-5 sm:px-6 py-3 text-[13px] font-semibold shadow-[0_10px_24px_-6px_rgba(223,90,56,0.55)] transition-all hover:scale-[1.02] cursor-pointer"
            >
              <span className="hidden sm:inline">{copy.heroSearchCta}</span>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Bottom Peek Strip of 3 Lifted Mini Route Cards */}
        <div className="mt-10 sm:mt-14 grid grid-cols-1 md:grid-cols-3 gap-5">
          {previewTours.map((tour) => {
            const title = prefs.lang === "ka" ? tour.titleKa : tour.titleEn;
            const stops = tour.multiCityStops;
            return (
              <a
                key={tour.id}
                href={`/tours/${tour.slug}`}
                className="group flex items-center gap-4 rounded-[24px] bg-white/92 backdrop-blur-md p-3.5 border border-[#1A1816]/6 shadow-modern-card shadow-modern-card-hover"
              >
                <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-[#EFE9DF]">
                  <img
                    src={tour.images[0]}
                    alt={title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#DF5A38]">
                      {tour.departureAirports.join(" / ")} · {tour.days}D
                    </span>
                    <span className="font-mono text-xs font-bold text-[#1A1816] tabular-nums">
                      {formatMoney(tour.pricePerPersonGel, prefs.currency, rates)}
                    </span>
                  </div>
                  <h3 className="mt-0.5 font-serif text-[19px] font-semibold text-[#1A1816] truncate">
                    {title}
                  </h3>
                  {stops.length > 1 ? (
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#6B6258] truncate">
                      {stops.slice(0, 4).map((stop, idx) => (
                        <Fragment key={stop.cityEn}>
                          <span className="truncate">
                            {prefs.lang === "ka" ? stop.cityKa : stop.cityEn}
                          </span>
                          {idx < Math.min(stops.length, 4) - 1 && (
                            <span className="text-[#DF5A38]">→</span>
                          )}
                        </Fragment>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-[11.5px] text-[#6B6258] truncate">
                      {prefs.lang === "ka" ? tour.subtitleKa : tour.subtitleEn}
                    </p>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
