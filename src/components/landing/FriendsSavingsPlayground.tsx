import { useState } from "react";
import { ArrowRight, Check, Sparkles, Users } from "lucide-react";
import type { AgencySettings, Tour, TravelerMode } from "@/types/tour";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";
import { t } from "@/lib/i18n";

interface FriendsSavingsPlaygroundProps {
  tours: Tour[];
  settings: AgencySettings;
}

const MODES: Array<{
  id: TravelerMode;
  count: number;
  labelEn: string;
  labelKa: string;
  badgeEn: string;
  badgeKa: string;
}> = [
  {
    id: "solo",
    count: 1,
    labelEn: "1 Person",
    labelKa: "1 ადამიანი",
    badgeEn: "Solo Escape",
    badgeKa: "ინდივიდუალური",
  },
  {
    id: "pair",
    count: 2,
    labelEn: "2 Adults",
    labelKa: "2 უფროსი",
    badgeEn: "Couple / Duo",
    badgeKa: "წყვილის ტარიფი",
  },
  {
    id: "friends4",
    count: 4,
    labelEn: "4 Friends Deal",
    labelKa: "4 მეგობრის აქცია",
    badgeEn: "Best Per-Person",
    badgeKa: "საუკეთესო ფასი",
  },
  {
    id: "family2plus2",
    count: 4,
    labelEn: "Family 2+2",
    labelKa: "ოჯახი 2+2",
    badgeEn: "Kids Special",
    badgeKa: "საოჯახო აქცია",
  },
];

export function FriendsSavingsPlayground({
  tours,
  settings,
}: FriendsSavingsPlaygroundProps) {
  const prefs = useClientPrefs();
  const copy = t(prefs.lang);

  const featuredGroupTours = tours
    .filter((item) => item.flags.isFourFriendsDeal || item.flags.isFamilySpecial)
    .slice(0, 4);

  const pool = featuredGroupTours.length > 0 ? featuredGroupTours : tours.slice(0, 4);
  const [selectedTourId, setSelectedTourId] = useState(pool[0]?.id || "");
  const [mode, setMode] = useState<TravelerMode>("friends4");

  const activeTour = pool.find((item) => item.id === selectedTourId) || pool[0];
  if (!activeTour) return null;

  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };
  const activeModeMeta = MODES.find((m) => m.id === mode) || MODES[2];
  const groupTotalGel = activeTour.groupPricing[mode];
  const perPersonGel = Math.round(groupTotalGel / activeModeMeta.count);
  const soloCompareGel = activeTour.groupPricing.solo;
  const savingsPct = Math.max(
    0,
    Math.round(((soloCompareGel - perPersonGel) / soloCompareGel) * 100)
  );

  const passOffsets =
    activeModeMeta.count === 1
      ? [0]
      : activeModeMeta.count === 2
        ? [-9, 9]
        : [-16, -5, 6, 17];

  const passColors = [
    "from-[#FFFDF8] to-[#F6ECE0]",
    "from-[#FAD9CF] to-[#F5BFB0]",
    "from-[#DCEBFA] to-[#C3DCF7]",
    "from-[#F4E6C8] to-[#EAD2A4]",
  ];

  return (
    <section className="py-16 sm:py-24 px-4">
      <div className="mx-auto max-w-[1380px] rounded-[36px] bg-white/92 backdrop-blur-xl border border-[#1A1816]/8 p-6 sm:p-10 lg:p-14 shadow-modern-dock">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Interactive Controls & Price Odometer */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.18em] uppercase text-[#DF5A38]">
              <Users className="w-3.5 h-3.5" />
              {copy.friendsEyebrow}
            </span>
            <h2 className="mt-2 font-serif text-[clamp(2rem,3.6vw,3.1rem)] font-semibold tracking-tight text-[#1A1816] leading-tight">
              {copy.friendsTitle}
            </h2>

            {/* Tour Selector Pills */}
            <div className="mt-6 flex flex-wrap gap-2">
              {pool.map((tour) => (
                <button
                  key={tour.id}
                  type="button"
                  onClick={() => setSelectedTourId(tour.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    tour.id === activeTour.id
                      ? "bg-[#1A1816] text-white border-[#1A1816] shadow-sm"
                      : "bg-[#F6F2EB]/70 text-[#6B6258] border-[#1A1816]/10 hover:text-[#1A1816]"
                  }`}
                >
                  {prefs.lang === "ka" ? tour.destinationCityKa : tour.destinationCityEn}
                </button>
              ))}
            </div>

            {/* Traveler Mode Selector */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    mode === m.id
                      ? "bg-[#DF5A38]/10 border-[#DF5A38] text-[#1A1816] shadow-modern-card"
                      : "bg-[#F6F2EB]/60 border-[#1A1816]/8 text-[#6B6258] hover:bg-[#F6F2EB]"
                  }`}
                >
                  <div className="text-xs font-bold">
                    {prefs.lang === "ka" ? m.labelKa : m.labelEn}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[#DF5A38]">
                    {prefs.lang === "ka" ? m.badgeKa : m.badgeEn}
                  </div>
                </button>
              ))}
            </div>

            {/* Animated Price Odometer Card */}
            <div className="mt-6 rounded-3xl bg-[#F6F2EB]/85 border border-[#1A1816]/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#6B6258]">
                  {prefs.lang === "ka" ? "ფასი 1 ადამიანზე" : "ESTIMATED PER PERSON"}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-[#1A1816] tabular-nums transition-all">
                    {formatMoney(perPersonGel, prefs.currency, rates)}
                  </span>
                  {savingsPct > 0 && (
                    <span className="rounded-full bg-emerald-600/12 text-emerald-800 px-2.5 py-0.5 font-mono text-xs font-bold">
                      -{savingsPct}% vs solo
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-[#6B6258] tabular-nums">
                  {prefs.lang === "ka" ? "ჯამური საგზური" : "Group Total"}:{" "}
                  <strong className="text-[#1A1816]">
                    {formatMoney(groupTotalGel, prefs.currency, rates)}
                  </strong>{" "}
                  ({activeModeMeta.count} {prefs.lang === "ka" ? "მგზავრი" : "travelers"})
                </div>
              </div>

              <a
                href={`/tours/${activeTour.slug}?mode=${mode}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] text-white px-5 py-3 text-xs font-semibold shadow-[0_12px_28px_-6px_rgba(223,90,56,0.5)] transition-transform hover:scale-[1.02]"
              >
                <span>
                  {prefs.lang === "ka" ? "დაჯავშნე ტარიფით" : "Configure Package"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Right Fanned 3D Boarding Passes Stack */}
          <div className="lg:col-span-6 relative h-[350px] sm:h-[400px] flex items-center justify-center perspective-1600">
            {passOffsets.map((angle, idx) => (
              <div
                key={`${activeTour.id}-${mode}-${idx}`}
                className={`absolute w-[250px] sm:w-[295px] rounded-[24px] bg-gradient-to-br ${passColors[idx % passColors.length]} border border-white p-5 shadow-[0_22px_50px_-14px_rgba(42,31,20,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-500 ease-out`}
                style={{
                  transform: `rotate(${angle}deg) translate3d(${idx * 12 - passOffsets.length * 4}px, ${Math.abs(angle) * 0.6}px, ${idx * 18}px)`,
                  zIndex: 10 + idx,
                }}
              >
                <div className="flex items-center justify-between border-b border-dashed border-[#1A1816]/20 pb-3">
                  <span className="font-mono text-[10px] font-bold tracking-[0.2em] uppercase text-[#6B6258]">
                    BODIALA PASS #{idx + 1}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1A1816] text-white px-2.5 py-0.5 font-mono text-[10px] font-semibold">
                    <Sparkles className="w-2.5 h-2.5 text-[#DF5A38]" />
                    {activeTour.flightInfo.outboundRoute}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="font-serif text-2xl font-semibold text-[#1A1816] leading-tight">
                    {prefs.lang === "ka"
                      ? activeTour.destinationCityKa
                      : activeTour.destinationCityEn}
                  </div>
                  <div className="mt-1 font-mono text-xs text-[#6B6258]">
                    {activeTour.days}D / {activeTour.nights}N · {activeTour.mealPlan} ·{" "}
                    {activeTour.flightInfo.carryOnKg + activeTour.flightInfo.checkedKg}kg
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-dashed border-[#1A1816]/20 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-800">
                    <Check className="w-3.5 h-3.5" />
                    <span>{prefs.lang === "ka" ? "დაზღვევა შედის" : "Insured"}</span>
                  </div>
                  <div className="font-mono text-lg font-bold text-[#1A1816] tabular-nums">
                    {formatMoney(perPersonGel, prefs.currency, rates)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
