import { RotateCcw } from "lucide-react";
import type {
  AgencySettings,
  DepartureAirport,
  MealPlan,
  Tour,
  TravelerMode,
} from "@/types/tour";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";

interface FilterSidebarRailProps {
  allTours: Tour[];
  settings: AgencySettings;
  minBudget: number;
  maxBudget: number;
  onBudgetChange: (min: number, max: number) => void;
  travelerMode: TravelerMode;
  onTravelerModeChange: (mode: TravelerMode) => void;
  mealPlan: MealPlan | "ALL";
  onMealPlanChange: (meal: MealPlan | "ALL") => void;
  airport: DepartureAirport | "ALL";
  onAirportChange: (ap: DepartureAirport | "ALL") => void;
  duration: "ALL" | "3-4" | "5-7" | "8-9";
  onDurationChange: (dur: "ALL" | "3-4" | "5-7" | "8-9") => void;
  minStars: number;
  onMinStarsChange: (stars: number) => void;
  onReset: () => void;
}

export function FilterSidebarRail({
  allTours,
  settings,
  minBudget,
  maxBudget,
  onBudgetChange,
  travelerMode,
  onTravelerModeChange,
  mealPlan,
  onMealPlanChange,
  airport,
  onAirportChange,
  duration,
  onDurationChange,
  minStars,
  onMinStarsChange,
  onReset,
}: FilterSidebarRailProps) {
  const prefs = useClientPrefs();
  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };

  // Compute 14 histogram buckets between 400 and 3500 GEL
  const histMin = 400;
  const histMax = 3500;
  const bucketCount = 14;
  const step = (histMax - histMin) / bucketCount;
  const buckets = Array.from({ length: bucketCount }, (_, i) => {
    const low = histMin + i * step;
    const high = low + step;
    const count = allTours.filter(
      (t) => t.pricePerPersonGel >= low && t.pricePerPersonGel < high + 1
    ).length;
    const inRange = high >= minBudget && low <= maxBudget;
    return { low, high, count, inRange };
  });
  const maxBucketCount = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <aside className="rounded-[28px] bg-white/95 border border-[#1A1816]/6 p-5 shadow-modern-card space-y-6">
      {/* Budget Mountain Histogram */}
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-bold text-[#1A1816]">
            {prefs.lang === "ka" ? "ბიუჯეტის დიაპაზონი" : "Budget Range"}
          </h3>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B6258] hover:text-[#DF5A38] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{prefs.lang === "ka" ? "გასუფთავება" : "Reset"}</span>
          </button>
        </div>
        <p className="mt-0.5 text-[11px] text-[#6B6258]">
          {prefs.lang === "ka"
            ? "ფასი 1 ადამიანზე (GEL ჰისტოგრამა)"
            : "Budget Mountain Histogram in GEL"}
        </p>

        {/* Histogram Bars */}
        <div className="mt-3 h-14 flex items-end gap-1 px-1">
          {buckets.map((b, i) => {
            const pct = Math.max(16, Math.round((b.count / maxBucketCount) * 100));
            return (
              <div
                key={i}
                className={`flex-1 rounded-t-sm transition-colors duration-200 ${
                  b.inRange ? "bg-[#DF5A38]" : "bg-[#E6DFD3]"
                }`}
                style={{ height: `${pct}%` }}
                title={`${Math.round(b.low)}–${Math.round(b.high)}₾ (${b.count})`}
              />
            );
          })}
        </div>

        {/* Min / Max Sliders */}
        <div className="mt-2 space-y-2">
          <input
            type="range"
            min={400}
            max={3400}
            step={50}
            value={minBudget}
            onChange={(e) => {
              const val = Math.min(Number(e.target.value), maxBudget - 100);
              onBudgetChange(val, maxBudget);
            }}
            aria-label="Minimum budget"
            className="w-full accent-[#DF5A38] cursor-pointer h-1.5"
          />
          <input
            type="range"
            min={500}
            max={3500}
            step={50}
            value={maxBudget}
            onChange={(e) => {
              const val = Math.max(Number(e.target.value), minBudget + 100);
              onBudgetChange(minBudget, val);
            }}
            aria-label="Maximum budget"
            className="w-full accent-[#DF5A38] cursor-pointer h-1.5"
          />
        </div>
        <div className="mt-1 flex items-center justify-between font-mono text-xs font-bold text-[#1A1816] tabular-nums">
          <span>{formatMoney(minBudget, prefs.currency, rates)}</span>
          <span>—</span>
          <span>{formatMoney(maxBudget, prefs.currency, rates)}</span>
        </div>
      </div>

      {/* Travelers & Live Price Mode */}
      <div className="pt-4 border-t border-[#1A1816]/8">
        <div className="text-[12.5px] font-bold text-[#1A1816] mb-2.5">
          {prefs.lang === "ka" ? "მგზავრები და ტარიფი" : "Travelers & Live Price Mode"}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: "solo", en: "1 Person", ka: "1 ადამიანი" },
              { id: "pair", en: "2 Adults", ka: "2 უფროსი" },
              { id: "friends4", en: "4 Friends ✓", ka: "4 მეგობარი ✓" },
              { id: "family2plus2", en: "Family 2+2", ka: "ოჯახი 2+2" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onTravelerModeChange(item.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                travelerMode === item.id
                  ? "bg-[#DF5A38]/10 border-[#DF5A38] text-[#DF5A38]"
                  : "bg-white border-[#1A1816]/12 text-[#6B6258] hover:text-[#1A1816]"
              }`}
            >
              {prefs.lang === "ka" ? item.ka : item.en}
            </button>
          ))}
        </div>
      </div>

      {/* Meal Plan */}
      <div className="pt-4 border-t border-[#1A1816]/8">
        <div className="text-[12.5px] font-bold text-[#1A1816] mb-2.5">
          {prefs.lang === "ka" ? "კვება" : "Meal Plan"}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "RO", "BB", "AI", "UAL"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onMealPlanChange(m)}
              className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-semibold border transition-all cursor-pointer ${
                mealPlan === m
                  ? "bg-[#1A1816] border-[#1A1816] text-white"
                  : "bg-white border-[#1A1816]/12 text-[#6B6258] hover:text-[#1A1816]"
              }`}
            >
              {m === "ALL" ? "All" : m}
            </button>
          ))}
        </div>
      </div>

      {/* Departure Airport */}
      <div className="pt-4 border-t border-[#1A1816]/8">
        <div className="text-[12.5px] font-bold text-[#1A1816] mb-2.5">
          {prefs.lang === "ka" ? "გაფრენის აეროპორტი" : "Departure Airport"}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "KUT", label: "Kutaisi KUT" },
              { id: "TBS", label: "Tbilisi TBS" },
            ] as const
          ).map((ap) => (
            <button
              key={ap.id}
              type="button"
              onClick={() => onAirportChange(ap.id)}
              className={`px-2 py-2 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer ${
                airport === ap.id
                  ? "bg-[#DF5A38]/10 border-[#DF5A38] text-[#DF5A38]"
                  : "bg-white border-[#1A1816]/12 text-[#6B6258] hover:text-[#1A1816]"
              }`}
            >
              {ap.label}
            </button>
          ))}
        </div>
      </div>

      {/* Duration */}
      <div className="pt-4 border-t border-[#1A1816]/8">
        <div className="text-[12.5px] font-bold text-[#1A1816] mb-2.5">
          {prefs.lang === "ka" ? "ხანგრძლივობა" : "Duration"}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "3-4", label: "3-4d" },
              { id: "5-7", label: "5-7d" },
              { id: "8-9", label: "8-9d" },
            ] as const
          ).map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onDurationChange(d.id)}
              className={`px-2 py-2 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer ${
                duration === d.id
                  ? "bg-[#DF5A38]/10 border-[#DF5A38] text-[#DF5A38]"
                  : "bg-white border-[#1A1816]/12 text-[#6B6258] hover:text-[#1A1816]"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hotel Stars */}
      <div className="pt-4 border-t border-[#1A1816]/8">
        <div className="text-[12.5px] font-bold text-[#1A1816] mb-2.5">
          {prefs.lang === "ka" ? "სასტუმროს კატეგორია" : "Hotel Category"}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {[0, 3, 4, 5].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onMinStarsChange(st)}
              className={`px-2 py-1.5 rounded-xl font-mono text-[11px] font-semibold border transition-all cursor-pointer ${
                minStars === st
                  ? "bg-[#1A1816] border-[#1A1816] text-white"
                  : "bg-white border-[#1A1816]/12 text-[#6B6258] hover:text-[#1A1816]"
              }`}
            >
              {st === 0 ? "Any" : `${st}★+`}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
