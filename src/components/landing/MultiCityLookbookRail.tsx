import { Fragment, useState } from "react";
import { ArrowRight, Train } from "lucide-react";
import type { AgencySettings, Tour } from "@/types/tour";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";
import { t } from "@/lib/i18n";

interface MultiCityLookbookRailProps {
  tours: Tour[];
  settings: AgencySettings;
}

export function MultiCityLookbookRail({
  tours,
  settings,
}: MultiCityLookbookRailProps) {
  const prefs = useClientPrefs();
  const copy = t(prefs.lang);
  const multiCityTours = tours.filter((item) => item.flags.isMultiCity || item.hotelTiers.length > 1);
  const [selectedTiers, setSelectedTiers] = useState<Record<string, number>>({});
  const [selectedMonths, setSelectedMonths] = useState<Record<string, number>>({});
  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };

  return (
    <section id="multicity" className="py-16 sm:py-24 px-4 overflow-hidden">
      <div className="mx-auto max-w-[1380px]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.18em] uppercase text-[#1C6DD0]">
              <Train className="w-3.5 h-3.5" />
              {copy.multiCityEyebrow}
            </span>
            <h2 className="mt-2 font-serif text-[clamp(2rem,3.8vw,3.4rem)] font-semibold tracking-tight text-[#1A1816]">
              {copy.multiCityTitle}
            </h2>
          </div>
          <a
            href="/explore?vibe=multi-city"
            className="inline-flex items-center gap-2 self-start rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#1A1816] border border-[#1A1816]/8 shadow-modern-card hover:bg-[#1A1816] hover:text-white transition-colors"
          >
            <span>{prefs.lang === "ka" ? "ყველა მულტი-ტური" : "All Multi-City Routes"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Horizontal Editorial Rail */}
        <div className="flex gap-6 overflow-x-auto pb-8 pt-2 snap-x snap-mandatory">
          {multiCityTours.map((tour) => {
            const tierIdx = selectedTiers[tour.id] ?? 0;
            const monthIdx = selectedMonths[tour.id] ?? 0;
            const activeTier = tour.hotelTiers[tierIdx];
            const activeMonth = tour.monthlyPrices[monthIdx];
            const basePrice = activeMonth ? activeMonth.priceGel : tour.pricePerPersonGel;
            const finalPrice = basePrice + (activeTier ? activeTier.priceDeltaGel : 0);

            return (
              <article
                key={tour.id}
                className="snap-start shrink-0 w-[320px] sm:w-[390px] rounded-[28px] bg-white border border-[#1A1816]/6 p-4 shadow-modern-card shadow-modern-card-hover flex flex-col justify-between"
              >
                <div>
                  {/* Photo Frame */}
                  <div className="relative h-56 rounded-[20px] overflow-hidden bg-[#EFE9DF]">
                    <img
                      src={tour.images[0]}
                      alt={tour.titleEn}
                      className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="rounded-full bg-white/90 backdrop-blur-md px-3 py-1 font-mono text-[11px] font-semibold text-[#1A1816] shadow-sm">
                        {tour.days} {prefs.lang === "ka" ? "დღე" : "Days"} · {tour.departureAirports.join("/")}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 rounded-full bg-[#1C6DD0] px-2.5 py-1 font-mono text-[11px] font-bold text-white shadow-sm">
                      {tour.bookingRating.toFixed(1)} ★
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="mt-4 font-serif text-[23px] font-semibold leading-tight text-[#1A1816]">
                    {prefs.lang === "ka" ? tour.titleKa : tour.titleEn}
                  </h3>

                  {/* Dotted Multi-City Route Timeline */}
                  {tour.multiCityStops.length > 1 && (
                    <div className="mt-3 pt-3 border-t border-[#1A1816]/8">
                      <div className="flex items-center justify-between gap-1">
                        {tour.multiCityStops.map((stop, sIdx) => (
                          <Fragment key={stop.cityEn}>
                            <div className="flex flex-col items-center text-center min-w-0">
                              <span className="w-2.5 h-2.5 rounded-full border-2 border-[#DF5A38] bg-white" />
                              <span className="mt-1 text-[11px] font-semibold text-[#1A1816] truncate max-w-[74px]">
                                {prefs.lang === "ka" ? stop.cityKa : stop.cityEn}
                              </span>
                              <span className="font-mono text-[9.5px] text-[#6B6258]">
                                {stop.nights}N
                              </span>
                            </div>
                            {sIdx < tour.multiCityStops.length - 1 && (
                              <div className="flex-1 border-b border-dashed border-[#6B6258]/40 -mt-5" />
                            )}
                          </Fragment>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Inline Hotel Tier Switch (e.g. Economy vs Comfort) */}
                  {tour.hotelTiers.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {tour.hotelTiers.slice(0, 2).map((tier, idx) => (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() =>
                            setSelectedTiers((prev) => ({ ...prev, [tour.id]: idx }))
                          }
                          className={`px-3 py-1.5 rounded-xl text-[11.5px] font-semibold border transition-all cursor-pointer ${
                            tierIdx === idx
                              ? "bg-[#DF5A38]/10 border-[#DF5A38] text-[#DF5A38]"
                              : "bg-[#F6F2EB]/60 border-[#1A1816]/10 text-[#6B6258] hover:text-[#1A1816]"
                          }`}
                        >
                          {prefs.lang === "ka" ? tier.labelKa : tier.labelEn}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Monthly Price Ladder Ribbons */}
                  {tour.monthlyPrices.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {tour.monthlyPrices.slice(0, 4).map((m, idx) => (
                        <button
                          key={m.month}
                          type="button"
                          onClick={() =>
                            setSelectedMonths((prev) => ({ ...prev, [tour.id]: idx }))
                          }
                          className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-semibold transition-all cursor-pointer ${
                            monthIdx === idx
                              ? "bg-[#1A1816] text-white"
                              : "bg-[#F6F2EB] text-[#6B6258] hover:text-[#1A1816]"
                          }`}
                        >
                          {prefs.lang === "ka" ? m.labelKa : m.labelEn}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Price Footer */}
                <div className="mt-4 pt-3 border-t border-[#1A1816]/8 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-xl font-bold text-[#1A1816] tabular-nums">
                      {formatMoney(finalPrice, prefs.currency, rates)}
                    </span>
                    <span className="ml-1 text-xs text-[#6B6258]">{copy.perPerson}</span>
                  </div>
                  <a
                    href={`/tours/${tour.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1816] hover:text-[#DF5A38] transition-colors"
                  >
                    <span>{copy.viewItinerary}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
