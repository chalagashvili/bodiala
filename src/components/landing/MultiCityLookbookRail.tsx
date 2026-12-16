import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { PublicSettings as AgencySettings, PublicTour as Tour } from "@/types/tour";
import { useClientPrefs, formatMoney } from "@/lib/clientStore";
import { quote } from "@/lib/pricing";
import { cover, duration } from "@/lib/i18n";

export function MultiCityLookbookRail({ tours, settings }: { tours: Tour[]; settings: AgencySettings }) {
  const { lang, currency } = useClientPrefs();
  const ka = lang === "ka";
  const options = tours.filter((t) => t.flags.isMultiCity);
  const [id, setId] = useState("");
  const [tier, setTier] = useState(0);
  const [month, setMonth] = useState(0);
  const tour = options.find((t) => t.id === id) || options[0];
  if (!tour) return null;
  const price = quote(tour, "friends4", tier, month).perPerson;
  const params = new URLSearchParams({
    tier: tour.hotelTiers[tier]?.id || "",
    month: tour.monthlyPrices[month]?.month || "",
  });
  return (
    <section id="multicity" className="section wrap">
      <div className="section-head">
        <h2 className="section-title">{ka ? "რამდენიმე ქალაქი ერთ ტურში" : "More than one stop"}</h2>
        <a className="inline-link" href="/explore?vibe=multi-city">
          {ka ? "ყველა ტური" : "View all"}
          <ArrowRight size={18} />
        </a>
      </div>
      <div className="journey">
        <img
          key={tour.id}
          src={cover(tour)}
          alt={ka ? tour.destinationCityKa : tour.destinationCityEn}
          loading="lazy"
        />
        <div className="stack">
          <label>
            {ka ? "მარშრუტი" : "Itinerary"}
            <select
              value={tour.id}
              onChange={(e) => {
                setId(e.target.value);
                setTier(0);
                setMonth(0);
              }}
            >
              {options.map((t) => (
                <option key={t.id} value={t.id}>
                  {ka ? t.destinationCityKa : t.destinationCityEn}
                </option>
              ))}
            </select>
          </label>
          <ol className="stops">
            {tour.multiCityStops.map((s, i) => (
              <li key={i}>
                <strong>{ka ? s.cityKa : s.cityEn}</strong>
                <small>
                  {s.nights} {ka ? "ღამე" : "nights"}
                </small>
              </li>
            ))}
          </ol>
          {tour.hotelTiers.length > 0 && (
            <label>
              {ka ? "განთავსება" : "Accommodation"}
              <select value={tier} onChange={(e) => setTier(+e.target.value)}>
                {tour.hotelTiers.map((t, i) => (
                  <option key={t.id} value={i}>
                    {ka ? t.labelKa : t.labelEn}
                  </option>
                ))}
              </select>
            </label>
          )}
          {tour.monthlyPrices.length > 0 && (
            <fieldset>
              <legend>{ka ? "გამგზავრება" : "Departure"}</legend>
              <div className="choices">
                {tour.monthlyPrices.map((m, i) => (
                  <button key={i} onClick={() => setMonth(i)} aria-pressed={i === month}>
                    {ka ? m.labelKa : m.labelEn}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="journey-bottom">
            <div>
              <strong>{formatMoney(price, currency, settings)}</strong>
              <small>{duration(tour, lang)}</small>
            </div>
            <a className="action" href={`/tours/${tour.slug}?${params}`}>
              {ka ? "ტურის ნახვა" : "View tour"}
              <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
