import { useState } from "react";
import { ArrowRight, Plane } from "lucide-react";
import type { PublicSettings as AgencySettings, PublicTour as Tour, TravelerMode } from "@/types/tour";
import { useClientPrefs, formatMoney } from "@/lib/clientStore";
import { groupNames, duration } from "@/lib/i18n";

export function FriendsSavingsPlayground({ tours, settings }: { tours: Tour[]; settings: AgencySettings }) {
  const { lang, currency } = useClientPrefs();
  const ka = lang === "ka";
  const [id, setId] = useState("");
  const [mode, setMode] = useState<TravelerMode>("friends4");
  const pool = tours.filter(
    (t) => !t.flags.isAdultsOnly && (t.flags.isFourFriendsDeal || t.flags.isFamilySpecial),
  );
  const tour = pool.find((t) => t.id === id) || pool[0];
  if (!tour) return null;
  const amount = tour.groupPricing[mode];
  const count = mode === "solo" ? 1 : mode === "pair" ? 2 : 4;
  const saving = tour.groupPricing.solo * count - amount;
  return (
    <section className="group-section section">
      <div className="wrap journey">
        <div className="stack">
          <h2 className="section-title">{ka ? "ვისთან ერთად მიდიხარ?" : "Who’s coming along?"}</h2>
          <label>
            {ka ? "შეარჩიე ტური" : "Choose a tour"}
            <select value={tour.id} onChange={(e) => setId(e.target.value)}>
              {pool.map((t) => (
                <option key={t.id} value={t.id}>
                  {ka ? t.titleKa : t.titleEn}
                </option>
              ))}
            </select>
          </label>
          <div className="choices">
            {(Object.keys(groupNames[lang]) as TravelerMode[]).map((m) => (
              <button key={m} aria-pressed={m === mode} onClick={() => setMode(m)}>
                {groupNames[lang][m]}
              </button>
            ))}
          </div>
          <a className="inline-link justify-self-start" href={`/tours/${tour.slug}?mode=${mode}`}>
            {ka ? "ტურის ნახვა" : "View this tour"}
            <ArrowRight size={18} />
          </a>
        </div>
        <div className="fan" data-count={count}>
          {[3, 2, 1].map((n) => (
            <div key={n} aria-hidden="true" className="ticket ticket-leaf" data-sheet={n}>
              <Plane size={22} />
            </div>
          ))}
          <div className="ticket" aria-live="polite">
            <div className="flex justify-between gap-4">
              <strong>{tour.flightInfo.outboundRoute}</strong>
              <Plane size={24} />
            </div>
            <p>
              {duration(tour, lang)} · {groupNames[lang][mode]}
            </p>
            <div className="journey-bottom" key={mode}>
              <div>
                <small>{ka ? "ერთ ადამიანზე" : "Per person"}</small>
                <strong>{formatMoney(amount / count, currency, settings)}</strong>
              </div>
              <div>
                <small>{ka ? "ჯამში" : "Total"}</small>
                <strong>{formatMoney(amount, currency, settings)}</strong>
              </div>
            </div>
            {saving > 0 && (
              <p>
                {ka ? "ცალ-ცალკე დაჯავშნასთან შედარებით ზოგავთ" : "Savings compared with solo fares"}{" "}
                {formatMoney(saving, currency, settings)}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
