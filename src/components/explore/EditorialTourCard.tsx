import { type MouseEvent, Fragment, useState } from "react";
import { ArrowRight, Check, Heart, Sparkles } from "lucide-react";
import type { AgencySettings, Tour, TravelerMode } from "@/types/tour";
import {
  formatMoney,
  toggleCompareId,
  toggleSavedId,
  useClientPrefs,
} from "@/lib/clientStore";
import { getDisplayPriceForMode } from "@/lib/aiSearch";
import { calculateMonthlyInstallment } from "@/lib/georgiaTravelInfo";

interface EditorialTourCardProps {
  tour: Tour;
  settings: AgencySettings;
  travelerMode: TravelerMode;
  matchScore?: number;
  matchReason?: string;
}

export function EditorialTourCard({
  tour,
  settings,
  travelerMode,
  matchScore,
  matchReason,
}: EditorialTourCardProps) {
  const prefs = useClientPrefs();
  const [selectedTierIdx, setSelectedTierIdx] = useState(0);
  const [hoverImageIdx, setHoverImageIdx] = useState(0);

  const isCompared = prefs.compareIds.includes(tour.id);
  const isSaved = prefs.savedIds.includes(tour.id);
  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };

  const activeTier = tour.hotelTiers[selectedTierIdx];
  const baseModePrice = getDisplayPriceForMode(tour, travelerMode);
  const multiplier =
    travelerMode === "pair"
      ? 2
      : travelerMode === "friends4" || travelerMode === "family2plus2"
        ? 4
        : 1;
  const tierDelta =
    activeTier && baseModePrice.isTotalGroup
      ? activeTier.priceDeltaGel * multiplier
      : activeTier
        ? activeTier.priceDeltaGel
        : 0;
  const finalPrice = baseModePrice.priceGel + tierDelta;
  const monthlyPlanGel = calculateMonthlyInstallment(finalPrice, 12);

  const title = prefs.lang === "ka" ? tour.titleKa : tour.titleEn;
  const photos = tour.images.length > 0 ? tour.images : ["/images/tours/positano-arch.jpg"];

  const handlePhotoScrub = (e: MouseEvent<HTMLAnchorElement>) => {
    if (photos.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width));
    setHoverImageIdx(Math.floor(ratio * photos.length));
  };

  return (
    <article className="group rounded-[28px] bg-white border border-[#1A1816]/6 p-4 shadow-modern-card shadow-modern-card-hover flex flex-col justify-between">
      <div>
        {/* Photo with Hover Multi-Photo Scrub + Floating Badges */}
        <div className="relative aspect-[16/11] rounded-[20px] overflow-hidden bg-[#EFE9DF]">
          <a
            href={`/tours/${tour.slug}`}
            onMouseMove={handlePhotoScrub}
            onMouseLeave={() => setHoverImageIdx(0)}
            className="block w-full h-full"
          >
            <img
              src={photos[hoverImageIdx] || photos[0]}
              alt={title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </a>

          {/* Photo Scrub Indicators */}
          {photos.length > 1 && (
            <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex gap-1">
              {photos.slice(0, 6).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1 flex-1 rounded-full transition-all ${
                    idx === hoverImageIdx ? "bg-white" : "bg-white/40"
                  }`}
                />
              ))}
            </div>
          )}

          {/* Top Left Pill */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-white/92 backdrop-blur-md px-3 py-1 font-mono text-[11px] font-semibold text-[#1A1816] shadow-sm">
              {tour.days} {prefs.lang === "ka" ? "დღე" : "Days"} ·{" "}
              {tour.departureAirports.join("/")}
            </span>
            {typeof matchScore === "number" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DF5A38] px-2.5 py-1 font-mono text-[11px] font-bold text-white shadow-sm">
                <Sparkles className="w-3 h-3" />
                {matchScore}%
              </span>
            )}
          </div>

          {/* Top Right Cluster: Booking Rating + Heart + Compare */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <span className="rounded-full bg-[#1C6DD0] px-2.5 py-1 font-mono text-[11px] font-bold text-white shadow-sm">
              {tour.bookingRating.toFixed(1)} ★
            </span>
            <button
              type="button"
              onClick={() => toggleSavedId(tour.id)}
              aria-label={`Save ${tour.titleEn}`}
              title="Save to wishlist"
              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                isSaved
                  ? "bg-[#DF5A38] border-[#DF5A38] text-white"
                  : "bg-white/92 border-[#1A1816]/15 text-[#1A1816] hover:text-[#DF5A38]"
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? "fill-white" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => toggleCompareId(tour.id)}
              aria-label={`Compare ${tour.titleEn}`}
              title="Compare tour"
              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                isCompared
                  ? "bg-[#1A1816] border-[#1A1816] text-white"
                  : "bg-white/92 border-[#1A1816]/15 text-transparent hover:border-[#1A1816]"
              }`}
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* AI Match Reason Chip */}
        {matchReason && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#DF5A38]/8 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#DF5A38]">
            <span>✦ {matchReason}</span>
          </div>
        )}

        {/* Title */}
        <h3 className="mt-3 font-serif text-[22px] font-semibold leading-snug text-[#1A1816] line-clamp-2">
          <a href={`/tours/${tour.slug}`} className="hover:text-[#DF5A38] transition-colors">
            {title}
          </a>
        </h3>

        {/* Multi-City Timeline OR Inline Tier Switch */}
        {tour.multiCityStops.length > 1 ? (
          <div className="mt-3 pt-2.5 border-t border-[#1A1816]/8">
            <div className="flex items-center justify-between gap-1">
              {tour.multiCityStops.slice(0, 4).map((stop, idx) => (
                <Fragment key={stop.cityEn}>
                  <div className="flex flex-col items-center min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full border-2 border-[#6B6258] bg-white" />
                    <span className="mt-1 text-[11px] font-medium text-[#6B6258] truncate max-w-[70px]">
                      {prefs.lang === "ka" ? stop.cityKa : stop.cityEn}
                    </span>
                  </div>
                  {idx < Math.min(tour.multiCityStops.length, 4) - 1 && (
                    <div className="flex-1 border-b border-dashed border-[#6B6258]/40 -mt-4" />
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        ) : null}

        {tour.hotelTiers.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tour.hotelTiers.slice(0, 2).map((tier, idx) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSelectedTierIdx(idx)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-semibold border transition-all cursor-pointer ${
                  selectedTierIdx === idx
                    ? "bg-[#DF5A38]/10 border-[#DF5A38] text-[#1A1816]"
                    : "bg-[#F6F2EB]/65 border-[#1A1816]/10 text-[#6B6258] hover:text-[#1A1816]"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    selectedTierIdx === idx ? "bg-[#DF5A38]" : "border border-[#6B6258]"
                  }`}
                />
                <span>{prefs.lang === "ka" ? tier.labelKa : tier.labelEn}</span>
              </button>
            ))}
          </div>
        )}

        {/* Inclusion Telemetry */}
        <p className="mt-3 text-[12px] text-[#6B6258] truncate">
          {tour.flightInfo.checkedKg > 0
            ? `${tour.flightInfo.checkedKg}+${tour.flightInfo.carryOnKg}kg`
            : `${tour.flightInfo.carryOnKg}kg`}{" "}
          · {tour.mealPlan}
          {tour.flags.transferIncluded ? " · Transfer" : ""}
          {tour.flags.parkTicketIncluded ? " · Disneyland Ticket" : ""}
        </p>
      </div>

      {/* Footer Price + Installment Hint + View CTA */}
      <div className="mt-4 pt-3 border-t border-[#1A1816]/8 flex items-end justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-xl font-extrabold text-[#1A1816] tabular-nums">
              {formatMoney(finalPrice, prefs.currency, rates)}
            </span>
            {tour.oldPriceGel && travelerMode === "friends4" && selectedTierIdx === 0 && (
              <span className="font-mono text-xs text-[#6B6258] line-through tabular-nums">
                {formatMoney(tour.oldPriceGel, prefs.currency, rates)}
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#6B6258]">
            {baseModePrice.isTotalGroup
              ? travelerMode === "pair"
                ? prefs.lang === "ka"
                  ? "ჯამში 2 უფროსზე"
                  : "total for 2 adults"
                : prefs.lang === "ka"
                  ? "ჯამში ოჯახზე (2+2)"
                  : "total for Family 2+2"
              : prefs.lang === "ka"
                ? "/ 1 ადამიანზე"
                : "/ person"}
          </div>
          <div className="mt-0.5 font-mono text-[10px] font-semibold text-[#1C6DD0]">
            {prefs.lang === "ka"
              ? `განვადებით ~${formatMoney(monthlyPlanGel, prefs.currency, rates)}/თვე`
              : `or ~${formatMoney(monthlyPlanGel, prefs.currency, rates)}/mo (12m)`}
          </div>
        </div>

        <a
          href={`/tours/${tour.slug}?mode=${travelerMode}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A1816] hover:text-[#DF5A38] transition-colors shrink-0 pb-1"
        >
          <span>{prefs.lang === "ka" ? "იხილე ტური" : "View Itinerary"}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </article>
  );
}
