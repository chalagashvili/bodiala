import { cardSizes } from "@/lib/photos";
import { Photo } from "@/components/ui/Photo";
import { Dropdown } from "@/components/ui/Dropdown";
import { useState } from "react";
import { Heart, Check, Plus } from "lucide-react";
import type { PublicSettings as AgencySettings, PublicTour as Tour, TravelerMode } from "@/types/tour";
import { formatMoney, toggleCompareId, toggleSavedId, useClientPrefs } from "@/lib/clientStore";
import { cover, duration, origin } from "@/lib/i18n";
import { quote } from "@/lib/pricing";

export function EditorialTourCard({
  tour,
  settings,
  mode,
  priority,
  month,
}: {
  tour: Tour;
  settings: AgencySettings;
  mode: TravelerMode;
  priority: boolean;
  month: string;
}) {
  const { lang, currency, compareIds, savedIds } = useClientPrefs();
  const ka = lang === "ka";
  const [tier, setTier] = useState(0);
  const [image, setImage] = useState(0);
  const compared = compareIds.includes(tour.id);
  const saved = savedIds.includes(tour.id);
  const date = Math.max(
    0,
    tour.monthlyPrices.findIndex((m) => m.month.slice(0, 7) === month),
  );
  const { total, perPerson, count } = quote(tour, mode, tier, date);
  const name = ka ? tour.titleKa : tour.titleEn;
  const params = new URLSearchParams({
    mode,
    tier: tour.hotelTiers[tier]?.id || "",
    month: tour.monthlyPrices[date]?.month || "",
  });
  const href = `/tours/${tour.slug}?${params}`;
  return (
    <article className="catalog-card">
      <div className="catalog-photo">
        <a
          href={href}
          onMouseLeave={() => setImage(0)}
          onMouseMove={(e) => {
            if (tour.images.length <= 1) return;
            const r = e.currentTarget.getBoundingClientRect();
            setImage(
              Math.min(
                tour.images.length - 1,
                Math.floor(((e.clientX - r.left) * tour.images.length) / r.width),
              ),
            );
          }}
        >
          <Photo
            sizes={cardSizes}
            alt={name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            src={tour.images[image] || cover(tour)}
          />
        </a>
        <button
          className="icon-btn heart"
          aria-label={ka ? "ტურის შენახვა" : "Save tour"}
          aria-pressed={saved}
          onClick={() => toggleSavedId(tour.id)}
        >
          <Heart size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="card-content">
        <p>
          {origin(tour, lang)} · {duration(tour, lang)}
        </p>
        <h2>
          <a href={href}>{name}</a>
        </h2>
        <div className="card-config">
          {tour.hotelTiers.length > 1 && (
            <Dropdown
              label={(ka ? "განთავსება" : "Accommodation") + " · " + name}
              hideLabel
              value={tier}
              onChange={setTier}
              items={tour.hotelTiers.map((hotel, value) => ({
                value,
                label: ka ? hotel.labelKa : hotel.labelEn,
              }))}
            />
          )}
          <a className="quote" href={href}>
            <strong>{formatMoney(perPerson, currency, settings)}</strong>{" "}
            {ka ? "ერთ ადამიანზე" : "per person"}
            {count > 1 && (
              <small>
                {ka ? "ჯამში" : "Total"} {formatMoney(total, currency, settings)}
              </small>
            )}
          </a>
          <div className="card-bottom">
            <small>
              ≈ {formatMoney(Math.ceil(perPerson / 12), currency, settings)} {ka ? "თვეში" : "monthly"}
            </small>
            <button className="quiet" aria-pressed={compared} onClick={() => toggleCompareId(tour.id)}>
              {compared ? <Check size={16} /> : <Plus size={16} />}
              {ka ? "შედარება" : "Compare"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
