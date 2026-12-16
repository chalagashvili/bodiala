import { type SyntheticEvent, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  Heart,
  Luggage,
  MessageCircle,
  Plane,
  Printer,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { AgencySettings, Tour, TravelerMode } from "@/types/tour";
import {
  formatMoney,
  toggleSavedId,
  useClientPrefs,
} from "@/lib/clientStore";
import { getDisplayPriceForMode } from "@/lib/aiSearch";
import {
  calculateMonthlyInstallment,
  GEORGIAN_BANKS,
  getGeorgiaTravelInfo,
  INSTALLMENT_TERMS,
} from "@/lib/georgiaTravelInfo";

interface TourConfiguratorProps {
  tour: Tour;
  settings: AgencySettings;
  initialMode?: TravelerMode;
  relatedTours?: Tour[];
}

export function TourConfigurator({
  tour,
  settings,
  initialMode = "friends4",
  relatedTours = [],
}: TourConfiguratorProps) {
  const prefs = useClientPrefs();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [mode, setMode] = useState<TravelerMode>(initialMode);
  const [tierIdx, setTierIdx] = useState(0);
  const [monthIdx, setMonthIdx] = useState(0);

  // Georgian 0% Bank Installment (განვადება) State
  const [useInstallment, setUseInstallment] = useState(false);
  const [installmentBank, setInstallmentBank] = useState<string>(GEORGIAN_BANKS[0].id);
  const [installmentMonths, setInstallmentMonths] = useState<number>(12);
  const [inviteCopied, setInviteCopied] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const isSaved = prefs.savedIds.includes(tour.id);
  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };
  const activeTier = tour.hotelTiers[tierIdx];
  const activeMonth = tour.monthlyPrices[monthIdx];

  const baseMode = getDisplayPriceForMode(tour, mode);
  const travelerCount = mode === "solo" ? 1 : mode === "pair" ? 2 : 4;
  const monthDelta = activeMonth
    ? activeMonth.priceGel - tour.pricePerPersonGel
    : 0;
  const tierDelta = activeTier ? activeTier.priceDeltaGel : 0;
  const baseTotalGroup = baseMode.isTotalGroup
    ? baseMode.priceGel
    : baseMode.priceGel * travelerCount;
  const estimatedTotalGel = Math.max(
    400,
    baseTotalGroup + (monthDelta + tierDelta) * travelerCount
  );
  const perPersonGel = Math.round(estimatedTotalGel / travelerCount);
  const monthlyPerPersonGel = calculateMonthlyInstallment(
    perPersonGel,
    installmentMonths
  );
  const travelInfo = getGeorgiaTravelInfo(tour.countryEn, tour.departureAirports);

  const handleBookSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tourId: tour.id,
          tourTitle: tour.titleEn,
          customerName,
          phone,
          travelerMode: mode,
          preferredMonth: activeMonth?.labelEn || "Flexible",
          hotelTier: activeTier?.name || "Standard",
          estimatedTotalGel,
          notes,
          installmentBank: useInstallment ? installmentBank : undefined,
          installmentMonths: useInstallment ? installmentMonths : undefined,
          source: "booking",
        }),
      });
      if (!res.ok) {
        throw new Error("Could not submit booking request.");
      }
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyFriendInvite = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : `https://bodiala.ge/tours/${tour.slug}`;
    const invite = `✈️ ${tour.titleEn} (${tour.days}D/${tour.nights}N)\n💰 ${perPersonGel.toLocaleString()}₾ per person (${mode})\n🔗 ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(invite);
    } catch {
      // ignore clipboard errors
    }
    setInviteCopied(true);
    window.setTimeout(() => setInviteCopied(false), 2200);
  };

  const cleanWa = settings.whatsappPhone.replace(/[^0-9]/g, "");
  const installmentText = useInstallment
    ? ` · Installment: ${installmentBank} (${installmentMonths}m ~${monthlyPerPersonGel}₾/mo)`
    : "";
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hello Mariami! I want to lock "${tour.titleEn}" (${mode}, ${activeMonth?.labelEn || "Flexible"}, ${activeTier?.name || "Standard"}, est. ${estimatedTotalGel}₾ total / ${perPersonGel}₾ pp${installmentText}).`
  )}`;

  const title = prefs.lang === "ka" ? tour.titleKa : tour.titleEn;
  const subtitle = prefs.lang === "ka" ? tour.subtitleKa : tour.subtitleEn;
  const description = prefs.lang === "ka" ? tour.descriptionKa : tour.descriptionEn;
  const inclusions = prefs.lang === "ka" ? tour.inclusionsKa : tour.inclusionsEn;
  const exclusions = prefs.lang === "ka" ? tour.exclusionsKa : tour.exclusionsEn;

  return (
    <div className="mx-auto max-w-[1380px] px-4 pt-4 pb-24">
      {/* Top Action & Breadcrumb Strip */}
      <div className="print:hidden mb-5 flex flex-wrap items-center justify-between gap-3">
        <a
          href="/explore"
          className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#1A1816] shadow-modern-card border border-[#1A1816]/8 hover:bg-[#1A1816] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{prefs.lang === "ka" ? "ყველა ტურზე დაბრუნება" : "Back to AI Explorer"}</span>
        </a>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleSavedId(tour.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border shadow-modern-card cursor-pointer ${
              isSaved
                ? "bg-[#DF5A38] border-[#DF5A38] text-white"
                : "bg-white border-[#1A1816]/10 text-[#1A1816]"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? "fill-white" : ""}`} />
            <span>{isSaved ? "Saved" : "Save"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyFriendInvite}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1A1816] shadow-modern-card border border-[#1A1816]/10 hover:text-[#DF5A38] cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{inviteCopied ? "Copied Invite ✓" : "Split with Friends"}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1A1816] shadow-modern-card border border-[#1A1816]/10 hover:text-[#1C6DD0] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Dossier</span>
          </button>

          <span className="rounded-full bg-[#1C6DD0] text-white px-3.5 py-1.5 font-mono text-xs font-bold shadow-sm">
            Booking {tour.bookingRating.toFixed(1)} ★ ({tour.bookingReviewCount.toLocaleString()})
          </span>
          {tour.bookingUrl && (
            <a
              href={tour.bookingUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1A1816] shadow-modern-card border border-[#1A1816]/10 hover:text-[#1C6DD0]"
            >
              <span>Booking.com</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Story, Gallery & Boarding Telemetry */}
        <div className="lg:col-span-7 space-y-6">
          {/* Hero Gallery Card */}
          <div className="rounded-[32px] bg-white p-3 border border-[#1A1816]/8 shadow-modern-dock">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="relative w-full aspect-[16/10] rounded-[24px] overflow-hidden bg-[#EFE9DF] cursor-zoom-in block"
            >
              <img
                src={tour.images[activeImageIdx] || tour.images[0]}
                alt={title}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
                {tour.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/92 backdrop-blur-md px-3 py-1 font-mono text-[10.5px] font-semibold text-[#1A1816] shadow-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </button>

            {tour.images.length > 1 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
                {tour.images.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                      activeImageIdx === idx
                        ? "border-[#DF5A38]"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Georgian Passport Visa & Travel Readiness Strip */}
          <div className="rounded-[24px] bg-white p-4 sm:p-5 border border-[#1A1816]/8 shadow-modern-card grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                GEORGIAN PASSPORT ENTRY
              </div>
              <div className="mt-1 text-xs font-bold text-[#1A1816]">
                {prefs.lang === "ka" ? travelInfo.visaBadgeKa : travelInfo.visaBadgeEn}
              </div>
              <div className="mt-0.5 text-[11px] text-[#6B6258]">
                {prefs.lang === "ka" ? travelInfo.docHintKa : travelInfo.docHintEn}
              </div>
            </div>

            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1C6DD0]">
                FLIGHT TIME
              </div>
              <div className="mt-1 text-xs font-bold text-[#1A1816]">
                {prefs.lang === "ka" ? travelInfo.flightDurationKa : travelInfo.flightDurationEn}
              </div>
              <div className="mt-0.5 text-[11px] text-[#6B6258]">
                {tour.flightInfo.outboundRoute}
              </div>
            </div>

            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#DF5A38]">
                DESTINATION CLIMATE
              </div>
              <div className="mt-1 text-xs font-bold text-[#1A1816]">
                {prefs.lang === "ka" ? travelInfo.climateKa : travelInfo.climateEn}
              </div>
              <div className="mt-0.5 text-[11px] text-[#6B6258]">
                24/7 Tbilisi Concierge Support
              </div>
            </div>
          </div>

          {/* Editorial Title & Description */}
          <div className="rounded-[28px] bg-white p-6 sm:p-8 border border-[#1A1816]/8 shadow-modern-card">
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#DF5A38]">
              {prefs.lang === "ka" ? tour.countryKa : tour.countryEn} · {tour.days}D /{" "}
              {tour.nights}N
            </div>
            <h1 className="mt-2 font-serif text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-tight text-[#1A1816]">
              {title}
            </h1>
            <p className="mt-2 text-sm font-medium text-[#1C6DD0]">{subtitle}</p>
            <p className="mt-4 text-[15px] text-[#6B6258] leading-relaxed">
              {description}
            </p>

            {/* Flight & Baggage Boarding Telemetry */}
            <div className="mt-6 rounded-2xl bg-[#F6F2EB] border border-[#1A1816]/8 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-start gap-2.5">
                <Plane className="w-4 h-4 text-[#DF5A38] mt-0.5 shrink-0" />
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#6B6258]">
                    FLIGHT ROUTE
                  </div>
                  <div className="font-mono text-xs font-bold text-[#1A1816] mt-0.5">
                    {tour.flightInfo.outboundRoute}
                  </div>
                  <div className="text-[11px] text-[#6B6258]">
                    {tour.flightInfo.airline} · {tour.flightInfo.outboundTime}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Luggage className="w-4 h-4 text-[#1C6DD0] mt-0.5 shrink-0" />
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#6B6258]">
                    BAGGAGE
                  </div>
                  <div className="font-mono text-xs font-bold text-[#1A1816] mt-0.5">
                    {tour.flightInfo.checkedKg > 0
                      ? `${tour.flightInfo.checkedKg}kg + ${tour.flightInfo.carryOnKg}kg`
                      : `${tour.flightInfo.carryOnKg}kg Cabin`}
                  </div>
                  <div className="text-[11px] text-[#6B6258]">Check-in supported</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#6B6258]">
                    PROTECTION
                  </div>
                  <div className="font-mono text-xs font-bold text-[#1A1816] mt-0.5">
                    {tour.flags.insuranceIncluded ? "Insured" : "Optional"} ·{" "}
                    {tour.flags.transferIncluded ? "Transfer" : "City Rail"}
                  </div>
                  <div className="text-[11px] text-[#6B6258]">Meal: {tour.mealPlan}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Multi-City Itinerary & Hotels */}
          {tour.multiCityStops.length > 0 && (
            <div className="rounded-[28px] bg-white p-6 sm:p-8 border border-[#1A1816]/8 shadow-modern-card">
              <h2 className="font-serif text-2xl font-semibold text-[#1A1816] mb-5">
                {prefs.lang === "ka" ? "მარშრუტი და სასტუმროები" : "Route & Verified Stays"}
              </h2>
              <div className="space-y-4">
                {tour.multiCityStops.map((stop, idx) => (
                  <div
                    key={stop.cityEn + idx}
                    className="flex items-start justify-between gap-4 rounded-2xl bg-[#F6F2EB]/70 p-4 border border-[#1A1816]/6"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1A1816] text-white font-mono text-xs font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-serif text-xl font-semibold text-[#1A1816]">
                          {prefs.lang === "ka" ? stop.cityKa : stop.cityEn} · {stop.nights}{" "}
                          {prefs.lang === "ka" ? "ღამე" : "nights"}
                        </div>
                        <div className="text-sm text-[#6B6258]">{stop.hotelName}</div>
                        {stop.transportToNext && (
                          <div className="mt-1 font-mono text-[11px] text-[#1C6DD0]">
                            ↳ Next: {stop.transportToNext}
                          </div>
                        )}
                      </div>
                    </div>

                    {stop.bookingUrl && (
                      <a
                        href={stop.bookingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#1C6DD0] border border-[#1C6DD0]/20 hover:bg-[#1C6DD0] hover:text-white transition-colors"
                      >
                        <span>Hotel</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Inclusions & Exclusions */}
          <div className="rounded-[28px] bg-white p-6 sm:p-8 border border-[#1A1816]/8 shadow-modern-card space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1A1816] mb-4">
                {prefs.lang === "ka" ? "ღირებულებაში შედის" : "Included in This Package"}
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {inclusions.map((inc) => (
                  <li key={inc} className="flex items-start gap-2.5 text-sm text-[#1A1816]">
                    <Check className="w-4 h-4 text-[#DF5A38] shrink-0 mt-0.5" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            {exclusions.length > 0 && (
              <div className="pt-5 border-t border-[#1A1816]/8">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#6B6258] mb-2.5">
                  {prefs.lang === "ka" ? "ღირებულებაში არ შედის" : "Not Included / Good to Know"}
                </h3>
                <ul className="space-y-1.5 text-xs text-[#6B6258]">
                  {exclusions.map((exc) => (
                    <li key={exc}>• {exc}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Elevated Package Configurator & Installments + Price-Lock Sidebar */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="rounded-[32px] bg-white p-6 sm:p-8 border border-[#1A1816]/8 shadow-modern-dock space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#1A1816]/8 pb-5">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#DF5A38] font-semibold">
                  {prefs.lang === "ka" ? "ცოცხალი კალკულატორი" : "LIVE PRICE CONFIGURATOR"}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-[#1A1816] tabular-nums">
                    {formatMoney(perPersonGel, prefs.currency, rates)}
                  </span>
                  <span className="text-xs text-[#6B6258]">
                    {prefs.lang === "ka" ? "/ 1 ადამიანი" : "/ person"}
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-[#6B6258] tabular-nums">
                  {prefs.lang === "ka" ? "სრული ჯგუფის ჯამი" : "Group Total"}:{" "}
                  <strong className="text-[#1A1816]">
                    {formatMoney(estimatedTotalGel, prefs.currency, rates)}
                  </strong>
                </div>
              </div>

              {tour.seatsLeft !== null && (
                <span className="rounded-full bg-[#DF5A38]/12 text-[#DF5A38] px-3 py-1 font-mono text-[11px] font-bold">
                  {tour.seatsLeft} seats left
                </span>
              )}
            </div>

            {/* Traveler Group Selector */}
            <div>
              <label className="block text-xs font-bold text-[#1A1816] mb-2">
                {prefs.lang === "ka" ? "1. მგზავრების რაოდენობა" : "1. Travelers"}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: "solo", label: "1 Person" },
                    { id: "pair", label: "2 Adults" },
                    { id: "friends4", label: "4 Friends" },
                    { id: "family2plus2", label: "Family 2+2" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      mode === m.id
                        ? "bg-[#1A1816] border-[#1A1816] text-white"
                        : "bg-[#F6F2EB]/60 border-[#1A1816]/10 text-[#6B6258] hover:text-[#1A1816]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Hotel Tier Selector */}
            {tour.hotelTiers.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-[#1A1816] mb-2">
                  {prefs.lang === "ka" ? "2. სასტუმროს კატეგორია" : "2. Hotel Tier"}
                </label>
                <div className="space-y-2">
                  {tour.hotelTiers.map((tier, idx) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setTierIdx(idx)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        tierIdx === idx
                          ? "bg-[#DF5A38]/8 border-[#DF5A38] text-[#1A1816]"
                          : "bg-white border-[#1A1816]/12 text-[#6B6258]"
                      }`}
                    >
                      <span className="text-xs font-semibold">
                        {tier.name} ({tier.stars}★ · {tier.mealPlan})
                      </span>
                      <span className="font-mono text-xs font-bold text-[#DF5A38]">
                        {tier.priceDeltaGel === 0
                          ? "Base"
                          : `+${formatMoney(tier.priceDeltaGel, prefs.currency, rates)}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Month Selector */}
            {tour.monthlyPrices.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-[#1A1816] mb-2">
                  {prefs.lang === "ka" ? "3. სასურველი პერიოდი" : "3. Departure Period"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {tour.monthlyPrices.map((m, idx) => (
                    <button
                      key={m.month}
                      type="button"
                      onClick={() => setMonthIdx(idx)}
                      className={`px-3 py-1.5 rounded-full font-mono text-xs font-semibold border transition-all cursor-pointer ${
                        monthIdx === idx
                          ? "bg-[#1A1816] border-[#1A1816] text-white"
                          : "bg-white border-[#1A1816]/12 text-[#6B6258]"
                      }`}
                    >
                      {prefs.lang === "ka" ? m.labelKa : m.labelEn} ·{" "}
                      {formatMoney(m.priceGel, prefs.currency, rates)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive Georgian 0% Bank Installments (განვადება) */}
            <div className="rounded-2xl bg-[#F6F2EB]/90 border border-[#1A1816]/8 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1A1816] cursor-pointer">
                  <Building2 className="w-4 h-4 text-[#1C6DD0]" />
                  <span>
                    {prefs.lang === "ka"
                      ? "0% საბანკო განვადება"
                      : "Georgian Bank Installment (განვადება)"}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setUseInstallment((v) => !v)}
                  className={`px-3 py-1 rounded-full font-mono text-[10.5px] font-bold cursor-pointer transition-colors ${
                    useInstallment
                      ? "bg-[#1C6DD0] text-white"
                      : "bg-white text-[#6B6258] border border-[#1A1816]/12"
                  }`}
                >
                  {useInstallment ? "Active ✓" : "Calculate"}
                </button>
              </div>

              {useInstallment && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-3 gap-1.5">
                    {GEORGIAN_BANKS.map((bank) => (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setInstallmentBank(bank.id)}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                          installmentBank === bank.id
                            ? "bg-[#1A1816] border-[#1A1816] text-white"
                            : "bg-white border-[#1A1816]/10 text-[#6B6258]"
                        }`}
                      >
                        {prefs.lang === "ka" ? bank.labelKa : bank.labelEn}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1">
                      {INSTALLMENT_TERMS.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setInstallmentMonths(term)}
                          className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-bold cursor-pointer ${
                            installmentMonths === term
                              ? "bg-[#DF5A38] text-white"
                              : "bg-white text-[#6B6258]"
                          }`}
                        >
                          {term}m
                        </button>
                      ))}
                    </div>
                    <div className="font-mono text-sm font-extrabold text-[#1C6DD0] tabular-nums">
                      ~{formatMoney(monthlyPerPersonGel, prefs.currency, rates)}/mo
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Booking Request Form */}
            {submitted ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <div className="font-serif text-2xl font-semibold text-[#1A1816]">
                  {prefs.lang === "ka"
                    ? "მოთხოვნა გაგზავნილია მარიამთან!"
                    : "Price Lock Request Sent!"}
                </div>
                <p className="text-xs text-[#6B6258]">
                  {prefs.lang === "ka"
                    ? "ბოდიალას ოპერატორი მარიამი გადაამოწმებს მიმდინარე ბილეთებს და დაგიკავშირდებათ."
                    : "Mariami will verify live flight availability & confirm your reservation shortly."}
                </p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#DF5A38] text-white px-5 py-2.5 text-xs font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Open Pre-Filled WhatsApp</span>
                </a>
              </div>
            ) : (
              <form
                onSubmit={handleBookSubmit}
                className="print:hidden space-y-3 pt-2 border-t border-[#1A1816]/8"
              >
                <input
                  required
                  type="text"
                  placeholder={prefs.lang === "ka" ? "თქვენი სახელი და გვარი" : "Your Full Name"}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-[#1A1816]/15 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#DF5A38]/40"
                />
                <input
                  required
                  type="tel"
                  placeholder="Phone / WhatsApp (+995 5XX XX XX XX)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#1A1816]/15 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#DF5A38]/40"
                />
                <input
                  type="text"
                  placeholder={prefs.lang === "ka" ? "სასურველი თარიღები ან კომენტარი" : "Exact dates or special requests"}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#1A1816]/15 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#DF5A38]/40"
                />

                {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] disabled:opacity-60 text-white py-3.5 text-sm font-semibold shadow-[0_12px_28px_-6px_rgba(223,90,56,0.5)] cursor-pointer transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {submitting
                      ? "Locking..."
                      : prefs.lang === "ka"
                        ? "ფასის დაფიქსირება / ჯავშანი"
                        : "Request Price Lock & Book"}
                  </span>
                </button>

                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1A1816] hover:bg-[#2d2926] text-white py-3 text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>
                    {prefs.lang === "ka" ? "პირდაპირ WhatsApp-ში მარიამთან" : "Instant WhatsApp to Mariami"}
                  </span>
                </a>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Similar Journeys Strip */}
      {relatedTours.length > 0 && (
        <section className="print:hidden mt-16 pt-10 border-t border-[#1A1816]/10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-3xl font-semibold text-[#1A1816]">
              {prefs.lang === "ka" ? "მსგავსი საგზურები" : "Similar Journeys You May Love"}
            </h2>
            <a
              href="/explore"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DF5A38]"
            >
              <span>All Tours</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedTours.map((rel) => (
              <a
                key={rel.id}
                href={`/tours/${rel.slug}`}
                className="group rounded-[26px] bg-white p-3.5 border border-[#1A1816]/8 shadow-modern-card shadow-modern-card-hover flex flex-col justify-between"
              >
                <div className="relative h-44 rounded-[18px] overflow-hidden bg-[#EFE9DF]">
                  <img
                    src={rel.images[0]}
                    alt={rel.titleEn}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-[#1C6DD0] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {rel.bookingRating.toFixed(1)} ★
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold text-[#DF5A38]">
                      {rel.departureAirports.join("/")} · {rel.days}D
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#1A1816] truncate">
                      {prefs.lang === "ka" ? rel.titleKa : rel.titleEn}
                    </h3>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-[#1A1816] shrink-0">
                    {formatMoney(rel.pricePerPersonGel, prefs.currency, rates)}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Photo Lightbox */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={tour.images[activeImageIdx] || tour.images[0]}
            alt={title}
            className="max-w-5xl max-h-[85vh] rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
