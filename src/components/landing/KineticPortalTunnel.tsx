import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Plane, Star, Sparkles } from "lucide-react";
import type { AgencySettings, Tour } from "@/types/tour";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";
import { t } from "@/lib/i18n";

interface KineticPortalTunnelProps {
  tours: Tour[];
  settings: AgencySettings;
}

export function KineticPortalTunnel({ tours, settings }: KineticPortalTunnelProps) {
  const prefs = useClientPrefs();
  const copy = t(prefs.lang);
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [progress, setProgress] = useState(0);

  const portalTours = tours
    .filter((item) => item.featuredInPortal)
    .sort((a, b) => a.portalOrder - b.portalOrder)
    .slice(0, 5);

  const activeTours = portalTours.length > 0 ? portalTours : tours.slice(0, 5);
  const totalCount = Math.max(1, activeTours.length);
  const activeIdx = Math.min(
    totalCount - 1,
    Math.max(0, Math.round(progress * (totalCount - 1)))
  );
  const activeTour = activeTours[activeIdx];
  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };

  useEffect(() => {
    if (typeof window === "undefined" || !sectionRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      triggerRef.current = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "+=300%",
        pin: true,
        scrub: 0.7,
        onUpdate: (self) => {
          setProgress(self.progress);
        },
      });
    }, sectionRef);

    return () => {
      triggerRef.current = null;
      ctx.revert();
    };
  }, [totalCount]);

  const jumpToPortal = (idx: number) => {
    const st = triggerRef.current;
    if (!st) return;
    const ratio = totalCount <= 1 ? 0 : idx / (totalCount - 1);
    const targetScroll = st.start + ratio * (st.end - st.start);
    window.scrollTo({ top: targetScroll, behavior: "smooth" });
  };

  if (!activeTour) return null;

  const activeTitle = prefs.lang === "ka" ? activeTour.titleKa : activeTour.titleEn;
  const activeSubtitle =
    prefs.lang === "ka" ? activeTour.subtitleKa : activeTour.subtitleEn;

  return (
    <section
      id="portal"
      ref={sectionRef}
      className="relative h-screen min-h-[680px] w-full overflow-hidden swiss-grid-bg border-y border-[#1A1816]/8"
    >
      {/* Precision Architectural Crosshair Reticles */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[14%] top-[20%] text-[#1A1816]/25 font-mono text-lg select-none">+</div>
        <div className="absolute right-[18%] top-[20%] text-[#1A1816]/25 font-mono text-lg select-none">+</div>
        <div className="absolute left-[14%] bottom-[18%] text-[#1A1816]/25 font-mono text-lg select-none">+</div>
        <div className="absolute right-[18%] bottom-[18%] text-[#1A1816]/25 font-mono text-lg select-none">+</div>
      </div>

      <div className="relative z-10 mx-auto max-w-[1380px] h-full px-4 sm:px-8 flex flex-col lg:flex-row items-center justify-between gap-8 py-16">
        {/* Left Kinetic Editorial Stage */}
        <div className="w-full lg:w-[44%] flex flex-col justify-center">
          <div className="inline-flex items-center gap-2.5 self-start rounded-full bg-white/85 backdrop-blur-xl px-4 py-1.5 border border-[#1A1816]/8 shadow-modern-card mb-5">
            <Sparkles className="w-3.5 h-3.5 text-[#DF5A38]" />
            <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#1A1816]">
              {copy.portalEyebrow}
            </span>
          </div>

          <div className="flex items-baseline gap-3 mb-2">
            <span className="font-mono text-sm font-bold text-[#DF5A38] tabular-nums">
              {String(activeIdx + 1).padStart(2, "0")}
            </span>
            <span className="font-mono text-xs text-[#6B6258] tabular-nums">
              / {String(totalCount).padStart(2, "0")} · {activeTour.countryEn.toUpperCase()}
            </span>
          </div>

          <h2 className="font-serif font-semibold tracking-tight leading-[1.02] text-[clamp(2.2rem,4vw,3.9rem)] text-[#1A1816] transition-all duration-300">
            {activeTitle}
          </h2>

          <p className="mt-3 text-[15px] sm:text-[16px] text-[#6B6258] max-w-lg leading-relaxed">
            {activeSubtitle}
          </p>

          {/* Live Glass Telemetry Pills */}
          <div className="mt-6 flex flex-wrap gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/92 backdrop-blur-xl px-4 py-2 border border-[#1A1816]/8 shadow-modern-card font-mono text-xs font-semibold text-[#1A1816]">
              <span className="w-2 h-2 rounded-full bg-[#DF5A38] animate-pulse" />
              {activeTour.flightInfo.outboundRoute} ·{" "}
              {formatMoney(activeTour.pricePerPersonGel, prefs.currency, rates)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/92 backdrop-blur-xl px-4 py-2 border border-[#1A1816]/8 shadow-modern-card font-mono text-xs font-semibold text-[#1C6DD0]">
              <Star className="w-3.5 h-3.5 fill-[#1C6DD0]" />
              Booking {activeTour.bookingRating.toFixed(1)} · {activeTour.days}D/{activeTour.nights}N
            </span>
          </div>

          {/* CTA */}
          <div className="mt-8 flex items-center gap-3">
            <a
              href={`/tours/${activeTour.slug}`}
              className="inline-flex items-center gap-2.5 rounded-full bg-[#1A1816] hover:bg-[#DF5A38] text-white px-6 py-3.5 text-sm font-semibold shadow-modern-pill transition-colors"
            >
              <span>{copy.portalCta}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="/explore"
              className="inline-flex items-center gap-2 rounded-full bg-white/90 hover:bg-white text-[#1A1816] px-5 py-3.5 text-sm font-semibold border border-[#1A1816]/10 shadow-modern-card transition-all"
            >
              <span>{copy.exploreBtn}</span>
            </a>
          </div>
        </div>

        {/* Right 3D Z-Axis Refractive Glass Portal Tunnel */}
        <div className="relative w-full lg:w-[52%] h-[360px] sm:h-[470px] lg:h-[560px] perspective-1600 flex items-center justify-center">
          {/* Concentric Spatial Rings */}
          <div
            className="pointer-events-none absolute w-[360px] sm:w-[440px] h-[360px] sm:h-[440px] rounded-full border border-dashed border-[#1C6DD0]/20 transition-transform duration-300"
            style={{
              transform: `rotate(${progress * 70}deg) scale(${0.92 + Math.sin(progress * Math.PI) * 0.1})`,
            }}
          />

          {/* Stacked Glass Destination Portals */}
          {activeTours.map((tour, idx) => {
            const floatIndex = progress * (totalCount - 1);
            const delta = idx - floatIndex; // 0 = front & center, + = deeper in tunnel, - = passed camera
            const isPassed = delta < -0.65;
            const translateZ = -delta * 210;
            const translateX = delta * 54;
            const translateY = delta * -10;
            const rotateY = -12 + delta * 2.5;
            const scale = Math.max(0.58, 1 - Math.abs(delta) * 0.13);
            const opacity = isPassed
              ? Math.max(0, 1 + (delta + 0.65) * 1.4)
              : Math.max(0.18, 1 - Math.max(0, delta) * 0.22);
            const zIndex = Math.round(50 - delta * 10);

            return (
              <a
                key={tour.id}
                href={`/tours/${tour.slug}`}
                aria-label={tour.titleEn}
                className="absolute w-[240px] sm:w-[300px] lg:w-[330px] aspect-[3/3.9] rounded-[30px] p-2.5 bg-white/55 backdrop-blur-xl border border-white/85 shadow-portal-glass transition-all duration-150 ease-out overflow-hidden"
                style={{
                  zIndex,
                  opacity,
                  transform: `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                  filter: delta > 1.2 ? `blur(${Math.min(2.5, (delta - 1.2) * 1.1)}px)` : "none",
                  pointerEvents: Math.abs(delta) < 0.6 ? "auto" : "none",
                }}
              >
                <div className="relative w-full h-full rounded-[22px] overflow-hidden">
                  <img
                    src={tour.images[0]}
                    alt={tour.titleEn}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/65 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="rounded-full bg-white/88 backdrop-blur-md px-3 py-1 font-mono text-[10px] font-bold text-[#1A1816]">
                      0{idx + 1} · {tour.departureAirports.join("/")}
                    </span>
                    <span className="rounded-full bg-[#DF5A38] px-3 py-1 font-mono text-[11px] font-bold text-white shadow-md tabular-nums">
                      {formatMoney(tour.pricePerPersonGel, prefs.currency, rates)}
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/80">
                      {prefs.lang === "ka" ? tour.countryKa : tour.countryEn}
                    </div>
                    <div className="font-serif text-xl font-semibold leading-tight mt-0.5">
                      {prefs.lang === "ka" ? tour.destinationCityKa : tour.destinationCityEn}
                    </div>
                  </div>
                </div>
              </a>
            );
          })}

          {/* Banking 3D Airplane & Telemetry Badge Gliding Along Scroll Path */}
          <div
            className="pointer-events-none absolute z-[80] flex items-center gap-2 rounded-full bg-white/92 backdrop-blur-xl px-4 py-2 border border-white shadow-modern-dock"
            style={{
              left: `${8 + progress * 22}%`,
              bottom: `${10 + Math.sin(progress * Math.PI) * 12}%`,
              transform: `rotate(${-8 + Math.cos(progress * Math.PI * 2) * 6}deg)`,
            }}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1C6DD0] text-white">
              <Plane className="w-3.5 h-3.5" />
            </span>
            <span className="font-mono text-[11px] font-bold text-[#1A1816]">
              ALT {Math.round(9800 + progress * 1400).toLocaleString()}M ·{" "}
              {activeTour.flightInfo.outboundRoute}
            </span>
          </div>
        </div>
      </div>

      {/* Right Edge Vertical Progress Scrubber */}
      <div className="hidden md:flex flex-col items-center gap-3 absolute right-5 top-1/2 -translate-y-1/2 z-40">
        <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#6B6258] [writing-mode:vertical-rl]">
          {String(activeIdx + 1).padStart(2, "0")} / {String(totalCount).padStart(2, "0")} ·{" "}
          {copy.portalScrollLabel}
        </span>
        <div className="flex flex-col gap-2 py-2">
          {activeTours.map((tour, idx) => (
            <button
              key={tour.id}
              type="button"
              onClick={() => jumpToPortal(idx)}
              aria-label={`Jump to ${tour.titleEn}`}
              className={`w-2.5 rounded-full transition-all cursor-pointer ${
                idx === activeIdx
                  ? "h-7 bg-[#DF5A38] shadow-[0_0_12px_rgba(223,90,56,0.55)]"
                  : "h-2.5 bg-[#1A1816]/20 hover:bg-[#1A1816]/50"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
