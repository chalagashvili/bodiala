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
      <label>
        {ka ? "მგზავრები" : "Travelers"}
        <select value={f.mode} onChange={(e) => change({ mode: e.target.value as TravelerMode })}>
          {Object.entries(groupNames[lang]).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        {ka ? "გამგზავრების ქალაქი" : "Departure city"}
        <select value={f.airport} onChange={(e) => change({ airport: e.target.value as PreferredAirport })}>
          {Object.entries(airports[lang]).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        {ka ? "გამგზავრების თვე" : "Departure month"}
        <select value={f.month} onChange={(e) => change({ month: e.target.value })}>
          <option value="">{all}</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m, lang)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {ka ? "ხანგრძლივობა" : "Length"}
        <select value={f.days} onChange={(e) => change({ days: e.target.value })}>
          <option value="">{all}</option>
          {["3-4", "5-7", "8+"].map((d) => (
            <option key={d} value={d}>
              {d} {ka ? "დღე" : "days"}
            </option>
          ))}
        </select>
      </label>
      <label>
        {ka ? "კვება" : "Meals"}
        <select value={f.meal} onChange={(e) => change({ meal: e.target.value as MealPlan | "ALL" })}>
          <option value="ALL">{all}</option>
          {Object.entries(meals[lang]).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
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
