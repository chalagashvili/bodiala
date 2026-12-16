import { Dropdown, choicesFrom } from "@/components/ui/Dropdown";
import { RotateCcw } from "lucide-react";
import type {
  PublicSettings as AgencySettings,
  MealPlan,
  PublicTour as Tour,
  TravelerMode,
} from "@/types/tour";
import { type PreferredAirport, formatMoney, useClientPrefs } from "@/lib/clientStore";
import { airports, groupNames, meals, monthLabel } from "@/lib/i18n";

export interface Filters {
  min: number;
  max: number;
  mode: TravelerMode;
  airport: PreferredAirport;
  meal: MealPlan | "ALL";
  stars: number;
  days: string;
  month: string;
}
export function FilterSidebarRail({
  tours,
  settings,
  value: f,
  change,
  reset,
  limit,
}: {
  tours: Tour[];
  settings: AgencySettings;
  value: Filters;
  change: (v: Partial<Filters>) => void;
  reset: () => void;
  limit: number;
}) {
  const { lang, currency } = useClientPrefs();
  const ka = lang === "ka";
  const all = ka ? "ყველა" : "All";
  const prices = tours.map((t) => t.pricePerPersonGel);
  const bars = Array.from(
    { length: 18 },
    (_, i) => prices.filter((p) => Math.min(17, Math.floor((p / limit) * 18)) === i).length,
  );
  const months = [...new Set(tours.flatMap((t) => t.monthlyPrices.map((m) => m.month.slice(0, 7))))].sort();
  const money = (v: number) => formatMoney(v, currency, settings);
  return (
    <aside className="filters fields">
      <div className="flex items-center justify-between gap-2">
        <h2>{ka ? "ფილტრები" : "Filters"}</h2>
        <button className="quiet" onClick={reset}>
          <RotateCcw size={15} />
          {ka ? "გასუფთავება" : "Reset"}
        </button>
      </div>
      <fieldset>
        <legend>{ka ? "ბიუჯეტი ერთ ადამიანზე" : "Budget per person"}</legend>
        <div className="histogram">
          {bars.map((n, i) => (
            <i
              key={i}
              style={{
                height: Math.max(4, (n / Math.max(...bars, 1)) * 100) + "%",
                opacity: (i * limit) / 18 > f.max || ((i + 1) * limit) / 18 < f.min ? 0.23 : 1,
              }}
            />
          ))}
        </div>
        <label>
          {ka ? "მინიმუმი" : "Minimum"} · {money(f.min)}
          <input
            type="range"
            min={0}
            max={limit}
            step={10}
            value={f.min}
            onChange={(e) => change({ min: Math.min(+e.target.value, f.max) })}
          />
        </label>
        <label>
          {ka ? "მაქსიმუმი" : "Maximum"} · {money(f.max)}
          <input
            type="range"
            min={0}
            max={limit}
            step={10}
            value={f.max}
            onChange={(e) => change({ max: Math.max(+e.target.value, f.min) })}
          />
        </label>
      </fieldset>
      <Dropdown
        label={ka ? "მგზავრები" : "Travelers"}
        value={f.mode}
        items={choicesFrom(groupNames[lang])}
        onChange={(mode) => change({ mode })}
      />
      <Dropdown
        label={ka ? "გამგზავრების ქალაქი" : "Departure city"}
        value={f.airport}
        items={choicesFrom(airports[lang])}
        onChange={(airport) => change({ airport })}
      />
      <Dropdown
        label={ka ? "გამგზავრების თვე" : "Departure month"}
        value={f.month}
        items={[
          { value: "", label: all },
          ...months.map((value) => ({ value, label: monthLabel(value, lang) })),
        ]}
        onChange={(month) => change({ month })}
      />
      <Dropdown
        label={ka ? "ხანგრძლივობა" : "Length"}
        value={f.days}
        items={[
          { value: "", label: all },
          ...["3-4", "5-7", "8+"].map((value) => ({ value, label: value + " " + (ka ? "დღე" : "days") })),
        ]}
        onChange={(days) => change({ days })}
      />
      <Dropdown
        label={ka ? "კვება" : "Meals"}
        value={f.meal}
        items={[{ value: "ALL" as const, label: all }, ...choicesFrom(meals[lang])]}
        onChange={(meal) => change({ meal })}
      />
      <fieldset>
        <legend>{ka ? "სასტუმროს კატეგორია" : "Hotel category"}</legend>
        <div className="choices">
          {[0, 3, 4, 5].map((v) => (
            <button key={v} aria-pressed={f.stars === v} onClick={() => change({ stars: v })}>
              {v ? `${v}★${v === 5 ? "" : "+"}` : all}
            </button>
          ))}
        </div>
      </fieldset>
    </aside>
  );
}
