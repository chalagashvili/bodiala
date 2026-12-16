import { type SyntheticEvent, useState } from "react";
import { ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import type {
  DepartureAirport,
  HotelTier,
  MealPlan,
  MonthlyPrice,
  MultiCityStop,
  Tour,
  TourCategory,
} from "@/types/tour";

interface TourEditorModalProps {
  tour: Partial<Tour> | null;
  onClose: () => void;
  onSave: (tourData: Partial<Tour>) => Promise<void>;
}

type EditorTab = "essentials" | "pricing" | "stops" | "media";

const IMAGE_PRESETS = [
  "/images/tours/positano-arch.jpg",
  "/images/tours/venice-carnival.jpg",
  "/images/tours/paris-disneyland.jpg",
  "/images/tours/sharm-baron-palms.jpg",
  "/images/tours/antalya-topkapi.jpg",
  "/images/tours/prague-vienna-budapest.jpg",
  "/images/tours/barcelona-madrid.jpg",
  "/images/tours/rome-florence.jpg",
  "/images/tours/vienna-winter.jpg",
  "/images/tours/lisbon-sunset.jpg",
];

export function TourEditorModal({ tour, onClose, onSave }: TourEditorModalProps) {
  const isNew = !tour?.id;
  const [activeTab, setActiveTab] = useState<EditorTab>("essentials");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [newImgInput, setNewImgInput] = useState("");

  const [form, setForm] = useState({
    id: tour?.id,
    slug: tour?.slug || "",
    titleEn: tour?.titleEn || "",
    titleKa: tour?.titleKa || "",
    subtitleEn: tour?.subtitleEn || "",
    subtitleKa: tour?.subtitleKa || "",
    descriptionEn: tour?.descriptionEn || "",
    descriptionKa: tour?.descriptionKa || "",
    category: (tour?.category || "euro-city-break") as TourCategory,
    countryEn: tour?.countryEn || "",
    countryKa: tour?.countryKa || "",
    destinationCityEn: tour?.destinationCityEn || "",
    destinationCityKa: tour?.destinationCityKa || "",
    lat: tour?.lat?.toString() ?? "",
    lng: tour?.lng?.toString() ?? "",
    departureAirports: tour?.departureAirports || (["KUT"] as DepartureAirport[]),
    days: tour?.days ?? 4,
    nights: tour?.nights ?? 3,
    mealPlan: (tour?.mealPlan || "RO") as MealPlan,
    hotelStars: tour?.hotelStars ?? 4,
    bookingRating: tour?.bookingRating ?? 8.8,
    bookingUrl: tour?.bookingUrl || "https://www.booking.com",
    baseOperatorPriceGel: tour?.baseOperatorPriceGel ?? 950,
    markupGel: tour?.markupGel ?? 250,
    oldPriceGel: tour?.oldPriceGel ?? null,
    soloGel: tour?.groupPricing?.solo ?? 0,
    pairGel: tour?.groupPricing?.pair ?? 0,
    friends4Gel: tour?.groupPricing?.friends4 ?? 0,
    familyGel: tour?.groupPricing?.family2plus2 ?? 0,
    monthlyPrices: (tour?.monthlyPrices || []) as MonthlyPrice[],
    hotelTiers: (tour?.hotelTiers || []) as HotelTier[],
    multiCityStops: (tour?.multiCityStops || []) as MultiCityStop[],
    images: (tour?.images?.length ? tour.images : ["/images/tours/positano-arch.jpg"]) as string[],
    outboundRoute: tour?.flightInfo?.outboundRoute || "KUT → DEST",
    airline: tour?.flightInfo?.airline || "Wizz Air",
    checkedKg: tour?.flightInfo?.checkedKg ?? 0,
    carryOnKg: tour?.flightInfo?.carryOnKg ?? 10,
    inclusionsTextEn: (tour?.inclusionsEn || ["Round-trip flights", "Hotel stay", "Insurance"]).join("\n"),
    inclusionsTextKa: (tour?.inclusionsKa || ["ავიაბილეთები", "სასტუმრო", "სამოგზაურო დაზღვევა"]).join("\n"),
    exclusionsTextEn: (tour?.exclusionsEn || ["Local city tax"]).join("\n"),
    exclusionsTextKa: (tour?.exclusionsKa || ["ტურისტული მოსაკრებელი"]).join("\n"),
    isFourFriendsDeal: Boolean(tour?.flags?.isFourFriendsDeal),
    isAdultsOnly: Boolean(tour?.flags?.isAdultsOnly),
    isFamilySpecial: Boolean(tour?.flags?.isFamilySpecial),
    isFlashDeal: Boolean(tour?.flags?.isFlashDeal),
    isMultiCity: Boolean(tour?.flags?.isMultiCity),
    featuredInPortal: Boolean(tour?.featuredInPortal),
    portalOrder: tour?.portalOrder ?? 10,
    status: (tour?.status || "published") as "published" | "draft",
  });

  const computedPerPerson = form.baseOperatorPriceGel + form.markupGel;
  const marginPct = computedPerPerson > 0 ? Math.round((form.markupGel / computedPerPerson) * 100) : 0;

  const toggleAirport = (ap: DepartureAirport) => {
    setForm((prev) => {
      const has = prev.departureAirports.includes(ap);
      const next = has ? prev.departureAirports.filter((x) => x !== ap) : [...prev.departureAirports, ap];
      return { ...prev, departureAirports: next.length ? next : [ap] };
    });
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError("");
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) {
          throw new Error(json.error || "ატვირთვა ვერ მოხერხდა");
        }
        setForm((prev) => ({
          ...prev,
          images: [json.url!, ...prev.images],
        }));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "ატვირთვა ვერ მოხერხდა");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.titleKa.trim()) {
      setActiveTab("essentials");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...tour,
        id: form.id,
        slug: form.slug || undefined,
        titleEn: form.titleEn || form.titleKa,
        titleKa: form.titleKa || form.titleEn,
        subtitleEn: form.subtitleEn,
        subtitleKa: form.subtitleKa || form.subtitleEn,
        descriptionEn: form.descriptionEn,
        descriptionKa: form.descriptionKa || form.descriptionEn,
        category: form.category,
        countryEn: form.countryEn || form.countryKa,
        countryKa: form.countryKa || form.countryEn,
        destinationCityEn: form.destinationCityEn || form.destinationCityKa,
        destinationCityKa: form.destinationCityKa || form.destinationCityEn,
        lat: Number(form.lat),
        lng: Number(form.lng),
        departureAirports: form.departureAirports,
        days: Number(form.days),
        nights: Number(form.nights),
        mealPlan: form.mealPlan,
        hotelStars: Number(form.hotelStars),
        bookingRating: Number(form.bookingRating),
        bookingUrl: form.bookingUrl,
        baseOperatorPriceGel: Number(form.baseOperatorPriceGel),
        markupGel: Number(form.markupGel),
        pricePerPersonGel: computedPerPerson,
        oldPriceGel: form.oldPriceGel ? Number(form.oldPriceGel) : null,
        groupPricing: {
          solo: form.soloGel > 0 ? Number(form.soloGel) : Math.round(computedPerPerson * 1.36),
          pair: form.pairGel > 0 ? Number(form.pairGel) : computedPerPerson * 2,
          friends4: form.friends4Gel > 0 ? Number(form.friends4Gel) : computedPerPerson * 4,
          family2plus2: form.familyGel > 0 ? Number(form.familyGel) : computedPerPerson * 4,
        },
        monthlyPrices: form.monthlyPrices,
        hotelTiers: form.hotelTiers,
        multiCityStops: form.multiCityStops,
        images: form.images.length ? form.images : ["/images/tours/positano-arch.jpg"],
        flightInfo: {
          airline: form.airline,
          direct: true,
          outboundRoute: form.outboundRoute,
          outboundTime: tour?.flightInfo?.outboundTime || "07:00 → 09:30",
          returnTime: tour?.flightInfo?.returnTime || "10:30 → 16:00",
          checkedKg: Number(form.checkedKg),
          carryOnKg: Number(form.carryOnKg),
          handbagKg: 0,
        },
        inclusionsEn: form.inclusionsTextEn
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        inclusionsKa: form.inclusionsTextKa
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        exclusionsEn: form.exclusionsTextEn
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        exclusionsKa: form.exclusionsTextKa
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        flags: {
          isFourFriendsDeal: form.isFourFriendsDeal,
          isAdultsOnly: form.isAdultsOnly,
          isFamilySpecial: form.isFamilySpecial,
          isFlashDeal: form.isFlashDeal,
          transferIncluded: tour?.flags?.transferIncluded ?? true,
          insuranceIncluded: tour?.flags?.insuranceIncluded ?? true,
          parkTicketIncluded: tour?.flags?.parkTicketIncluded ?? false,
          isMultiCity: form.isMultiCity || form.multiCityStops.length > 1,
        },
        featuredInPortal: form.featuredInPortal,
        portalOrder: Number(form.portalOrder),
        status: form.status,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl rounded-[28px] bg-white p-6 sm:p-8 shadow-dock max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-ink/10 pb-4">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-ink">
              {isNew ? "ახალი ტური" : `ტურის რედაქტირება · ${form.titleKa || form.titleEn}`}
            </h3>
            <p className="text-xs text-muted">აღწერა, ფასები, მარშრუტი, სასტუმროები და ფოტოები</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-soft flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Tab Navigation */}
        <div className="mt-4 flex flex-wrap gap-1.5 bg-soft p-1.5 rounded-full">
          {(
            [
              { id: "essentials", label: "1. აღწერა" },
              { id: "pricing", label: "2. ფასები" },
              { id: "stops", label: "3. სასტუმროები" },
              { id: "media", label: "4. ფრენა და ფოტოები" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 py-2 px-3 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === t.id ? "bg-ink text-white shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* TAB 1: ESSENTIALS */}
          {activeTab === "essentials" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">სათაური ინგლისურად</label>
                  <input
                    type="text"
                    value={form.titleEn}
                    onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">სათაური ქართულად *</label>
                  <input
                    type="text"
                    required
                    value={form.titleKa}
                    onChange={(e) => setForm((f) => ({ ...f, titleKa: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ქვესათაური ინგლისურად</label>
                  <input
                    type="text"
                    value={form.subtitleEn}
                    onChange={(e) => setForm((f) => ({ ...f, subtitleEn: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ქვესათაური ქართულად *</label>
                  <input
                    type="text"
                    value={form.subtitleKa}
                    onChange={(e) => setForm((f) => ({ ...f, subtitleKa: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ქვეყანა (EN)</label>
                  <input
                    type="text"
                    value={form.countryEn}
                    onChange={(e) => setForm((f) => ({ ...f, countryEn: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ქალაქი (EN)</label>
                  <input
                    type="text"
                    value={form.destinationCityEn}
                    onChange={(e) => setForm((f) => ({ ...f, destinationCityEn: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm"
                  />
                </div>
                <label className="text-xs font-bold text-muted">
                  ქვეყანა (KA)
                  <input
                    type="text"
                    value={form.countryKa}
                    onChange={(e) => setForm((f) => ({ ...f, countryKa: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-ink/15 px-3 py-2 text-sm font-normal text-ink"
                  />
                </label>
                <label className="text-xs font-bold text-muted">
                  ქალაქი (KA)
                  <input
                    type="text"
                    value={form.destinationCityKa}
                    onChange={(e) => setForm((f) => ({ ...f, destinationCityKa: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-ink/15 px-3 py-2 text-sm font-normal text-ink"
                  />
                </label>
                <label className="text-xs font-bold text-muted">
                  განედი
                  <input
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    value={form.lat}
                    onChange={(e) => setForm((f) => ({ ...f, lat: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-ink/15 px-3 py-2 text-sm font-normal text-ink"
                  />
                </label>
                <label className="text-xs font-bold text-muted">
                  გრძედი
                  <input
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    value={form.lng}
                    onChange={(e) => setForm((f) => ({ ...f, lng: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-ink/15 px-3 py-2 text-sm font-normal text-ink"
                  />
                </label>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">დღე</label>
                  <input
                    type="number"
                    value={form.days}
                    onChange={(e) => setForm((f) => ({ ...f, days: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ღამე</label>
                  <input
                    type="number"
                    value={form.nights}
                    onChange={(e) => setForm((f) => ({ ...f, nights: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">კვება</label>
                  <select
                    value={form.mealPlan}
                    onChange={(e) => setForm((f) => ({ ...f, mealPlan: e.target.value as MealPlan }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm bg-white"
                  >
                    {["RO", "BB", "HB", "AI", "UAL"].map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ვარსკვლავები</label>
                  <select
                    value={form.hotelStars}
                    onChange={(e) => setForm((f) => ({ ...f, hotelStars: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm bg-white"
                  >
                    {[3, 4, 5].map((s) => (
                      <option key={s} value={s}>
                        {s}★
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">Booking-ის რეიტინგი</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.bookingRating}
                    onChange={(e) => setForm((f) => ({ ...f, bookingRating: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">კატეგორია</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as TourCategory }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs bg-white"
                  >
                    <option value="euro-city-break">ევროპის ქალაქები</option>
                    <option value="multi-city">რამდენიმე ქალაქი</option>
                    <option value="beach-all-inclusive">ზღვისპირა დასვენება</option>
                    <option value="family-magic">ოჯახური დასვენება</option>
                    <option value="seasonal-carnival">კარნავალი</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">სტატუსი</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as "published" | "draft" }))
                    }
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm bg-white"
                  >
                    <option value="published">გამოქვეყნებული</option>
                    <option value="draft">მონახაზი</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {(["TBS", "KUT"] as const).map((ap) => (
                  <button
                    key={ap}
                    type="button"
                    onClick={() => toggleAirport(ap)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                      form.departureAirports.includes(ap)
                        ? "bg-ink text-white border-ink"
                        : "bg-white text-muted border-ink/15"
                    }`}
                  >
                    {ap}
                  </button>
                ))}
                {(
                  [
                    { key: "isFourFriendsDeal", label: "ოთხი მეგობარი" },
                    { key: "isFamilySpecial", label: "ოჯახი 2+2" },
                    { key: "isAdultsOnly", label: "მხოლოდ ზრდასრულებისთვის" },
                    { key: "isFlashDeal", label: "სპეციალური ფასი" },
                    { key: "isMultiCity", label: "რამდენიმე ქალაქი" },
                    { key: "featuredInPortal", label: "მთავარ გვერდზე ჩვენება" },
                  ] as const
                ).map((flag) => (
                  <label
                    key={flag.key}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form[flag.key]}
                      onChange={(e) => setForm((f) => ({ ...f, [flag.key]: e.target.checked }))}
                      className="accent-accent"
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">აღწერა ინგლისურად</label>
                  <textarea
                    rows={3}
                    value={form.descriptionEn}
                    onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">აღწერა ქართულად</label>
                  <textarea
                    rows={3}
                    value={form.descriptionKa}
                    onChange={(e) => setForm((f) => ({ ...f, descriptionKa: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRICING & MONTHLY LADDER */}
          {activeTab === "pricing" && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-soft p-4 border border-ink/10 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">თვითღირებულება (₾)</label>
                  <input
                    type="number"
                    value={form.baseOperatorPriceGel}
                    onChange={(e) => setForm((f) => ({ ...f, baseOperatorPriceGel: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-accent mb-1">
                    ფასნამატი +{form.markupGel}₾ ({marginPct}% მარჟა)
                  </label>
                  <input
                    type="range"
                    min={50}
                    max={1500}
                    step={10}
                    value={form.markupGel}
                    onChange={(e) => setForm((f) => ({ ...f, markupGel: Number(e.target.value) }))}
                    className="w-full accent-accent cursor-pointer"
                  />
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted">ფასი ერთ ადამიანზე</div>
                  <div className="text-2xl font-extrabold text-ink">
                    {computedPerPerson.toLocaleString()} ₾
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ძველი ფასი (₾)</label>
                  <input
                    type="number"
                    value={form.oldPriceGel ?? ""}
                    placeholder="არასავალდებულო"
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        oldPriceGel: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ერთი ადამიანი (₾)</label>
                  <input
                    type="number"
                    value={form.soloGel || ""}
                    placeholder={String(Math.round(computedPerPerson * 1.36))}
                    onChange={(e) => setForm((f) => ({ ...f, soloGel: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ორი ზრდასრული (₾)</label>
                  <input
                    type="number"
                    value={form.pairGel || ""}
                    placeholder={String(computedPerPerson * 2)}
                    onChange={(e) => setForm((f) => ({ ...f, pairGel: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ოთხი მეგობარი (₾)</label>
                  <input
                    type="number"
                    value={form.friends4Gel || ""}
                    placeholder={String(computedPerPerson * 4)}
                    onChange={(e) => setForm((f) => ({ ...f, friends4Gel: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ოჯახი 2+2 (₾)</label>
                  <input
                    type="number"
                    value={form.familyGel || ""}
                    placeholder={String(computedPerPerson * 4)}
                    onChange={(e) => setForm((f) => ({ ...f, familyGel: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Monthly Price Ladder */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink">ფასები თვეების მიხედვით</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        monthlyPrices: [
                          ...f.monthlyPrices,
                          {
                            month: "2027-06",
                            labelEn: "June",
                            labelKa: "ივნისი",
                            priceGel: computedPerPerson,
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-soft px-3 py-1 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>თვის დამატება</span>
                  </button>
                </div>

                {form.monthlyPrices.map((mp, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="თვე (EN)"
                      value={mp.labelEn}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          monthlyPrices: f.monthlyPrices.map((x, i) =>
                            i === idx ? { ...x, labelEn: e.target.value, month: e.target.value } : x,
                          ),
                        }))
                      }
                      className="col-span-4 rounded-lg border border-ink/15 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="თვე (KA)"
                      value={mp.labelKa}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          monthlyPrices: f.monthlyPrices.map((x, i) =>
                            i === idx ? { ...x, labelKa: e.target.value } : x,
                          ),
                        }))
                      }
                      className="col-span-4 rounded-lg border border-ink/15 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      value={mp.priceGel}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          monthlyPrices: f.monthlyPrices.map((x, i) =>
                            i === idx ? { ...x, priceGel: Number(e.target.value) } : x,
                          ),
                        }))
                      }
                      className="col-span-3 rounded-lg border border-ink/15 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          monthlyPrices: f.monthlyPrices.filter((_, i) => i !== idx),
                        }))
                      }
                      className="col-span-1 text-red-600 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: MULTI-CITY STOPS & HOTEL TIERS */}
          {activeTab === "stops" && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink">მარშრუტის ქალაქები</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        multiCityStops: [
                          ...f.multiCityStops,
                          {
                            cityEn: "City",
                            cityKa: "ქალაქი",
                            nights: 2,
                            hotelName: "Central Boutique Hotel 4★",
                            transportToNext: "High-Speed Train",
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-soft px-3 py-1 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>ქალაქის დამატება</span>
                  </button>
                </div>

                {form.multiCityStops.map((stop, idx) => (
                  <div key={idx} className="rounded-xl bg-soft/60 p-3 grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="ქალაქი (EN)"
                      value={stop.cityEn}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          multiCityStops: f.multiCityStops.map((s, i) =>
                            i === idx ? { ...s, cityEn: e.target.value } : s,
                          ),
                        }))
                      }
                      className="col-span-3 rounded-lg bg-white border border-ink/12 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="სასტუმროს სახელი"
                      value={stop.hotelName}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          multiCityStops: f.multiCityStops.map((s, i) =>
                            i === idx ? { ...s, hotelName: e.target.value } : s,
                          ),
                        }))
                      }
                      className="col-span-5 rounded-lg bg-white border border-ink/12 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      value={stop.nights}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          multiCityStops: f.multiCityStops.map((s, i) =>
                            i === idx ? { ...s, nights: Number(e.target.value) } : s,
                          ),
                        }))
                      }
                      className="col-span-2 rounded-lg bg-white border border-ink/12 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          multiCityStops: f.multiCityStops.filter((_, i) => i !== idx),
                        }))
                      }
                      className="col-span-2 text-red-600 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 pt-4 border-t border-ink/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink">სასტუმროს კატეგორიები</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        hotelTiers: [
                          ...f.hotelTiers,
                          {
                            id: `tier-${Date.now().toString(36)}`,
                            name: "Comfort 4★ (BB)",
                            labelEn: "Comfort",
                            labelKa: "კომფორტ",
                            stars: 4,
                            mealPlan: "BB",
                            priceDeltaGel: 280,
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-soft px-3 py-1 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>კატეგორიის დამატება</span>
                  </button>
                </div>

                {form.hotelTiers.map((tier, idx) => (
                  <div
                    key={tier.id + idx}
                    className="rounded-xl bg-soft/60 p-3 grid grid-cols-12 gap-2 items-center"
                  >
                    <input
                      type="text"
                      placeholder="კატეგორიის სახელი"
                      value={tier.name}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          hotelTiers: f.hotelTiers.map((t, i) =>
                            i === idx ? { ...t, name: e.target.value } : t,
                          ),
                        }))
                      }
                      className="col-span-5 rounded-lg bg-white border border-ink/12 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="სახელი ინგლისურად"
                      value={tier.labelEn}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          hotelTiers: f.hotelTiers.map((t, i) =>
                            i === idx ? { ...t, labelEn: e.target.value, labelKa: e.target.value } : t,
                          ),
                        }))
                      }
                      className="col-span-3 rounded-lg bg-white border border-ink/12 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="+GEL"
                      value={tier.priceDeltaGel}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          hotelTiers: f.hotelTiers.map((t, i) =>
                            i === idx ? { ...t, priceDeltaGel: Number(e.target.value) } : t,
                          ),
                        }))
                      }
                      className="col-span-2 rounded-lg bg-white border border-ink/12 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          hotelTiers: f.hotelTiers.filter((_, i) => i !== idx),
                        }))
                      }
                      className="col-span-2 text-red-600 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: FLIGHTS, INCLUSIONS & PHOTO UPLOAD */}
          {activeTab === "media" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">მარშრუტი</label>
                  <input
                    type="text"
                    value={form.outboundRoute}
                    onChange={(e) => setForm((f) => ({ ...f, outboundRoute: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ავიაკომპანია</label>
                  <input
                    type="text"
                    value={form.airline}
                    onChange={(e) => setForm((f) => ({ ...f, airline: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ჩასაბარებელი ბარგი (კგ)</label>
                  <input
                    type="number"
                    value={form.checkedKg}
                    onChange={(e) => setForm((f) => ({ ...f, checkedKg: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">ხელბარგი (კგ)</label>
                  <input
                    type="number"
                    value={form.carryOnKg}
                    onChange={(e) => setForm((f) => ({ ...f, carryOnKg: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Real Image Upload Dropzone */}
              <div className="rounded-2xl border-2 border-dashed border-accent/40 bg-[#FAF7F2] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/12 text-accent">
                      <Upload className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-ink">ტურის ფოტოები (JPG, PNG, WebP, AVIF)</div>
                      <div className="text-xs text-muted">ფოტოები ინახება სერვერზე</div>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 rounded-full bg-ink hover:bg-accent text-white px-4 py-2 text-xs font-semibold cursor-pointer transition-colors">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{uploading ? "იტვირთება…" : "ფაილების არჩევა"}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(e) => void handleFileUpload(e.target.files)}
                      className="hidden"
                    />
                  </label>
                </div>
                {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}

                {/* Active Gallery Strip */}
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {form.images.map((img, idx) => (
                    <div
                      key={img + idx}
                      className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 ${
                        idx === 0 ? "border-accent" : "border-white"
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 rounded bg-accent text-white px-1.5 py-0.5 text-[8px] font-bold">
                          მთავარი
                        </span>
                      )}
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              images: [img, ...f.images.filter((_, i) => i !== idx)],
                            }))
                          }
                          className="absolute bottom-1 left-1 rounded bg-black/70 text-white px-1.5 py-0.5 text-[8px] cursor-pointer"
                        >
                          მთავარ ფოტოდ არჩევა
                        </button>
                      )}
                      {form.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              images: f.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* ბმულის დამატება or Preset */}
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newImgInput}
                    onChange={(e) => setNewImgInput(e.target.value)}
                    placeholder="ან ჩასვი ფოტოს ბმული"
                    className="flex-1 rounded-xl border border-ink/15 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newImgInput.trim()) return;
                      setForm((f) => ({ ...f, images: [newImgInput.trim(), ...f.images] }));
                      setNewImgInput("");
                    }}
                    className="rounded-xl bg-white border border-ink/15 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    ბმულის დამატება
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          images: [preset, ...f.images.filter((x) => x !== preset)],
                        }))
                      }
                      className="px-2 py-0.5 rounded-md text-xs bg-white text-muted hover:text-accent border border-ink/8 cursor-pointer"
                    >
                      + {preset.split("/").pop()?.replace(".jpg", "")}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">
                    ფასში შედის (EN, თითო პუნქტი ახალ ხაზზე)
                  </label>
                  <textarea
                    rows={3}
                    value={form.inclusionsTextEn}
                    onChange={(e) => setForm((f) => ({ ...f, inclusionsTextEn: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">
                    ფასში შედის (KA, თითო პუნქტი ახალ ხაზზე)
                  </label>
                  <textarea
                    rows={3}
                    value={form.inclusionsTextKa}
                    onChange={(e) => setForm((f) => ({ ...f, inclusionsTextKa: e.target.value }))}
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-ink/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-soft px-5 py-2.5 text-xs font-semibold text-ink cursor-pointer"
            >
              გაუქმება
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-accent hover:bg-accent-deep text-white px-6 py-2.5 text-xs font-semibold shadow-sm cursor-pointer"
            >
              {saving ? "ინახება…" : isNew ? "ტურის შენახვა" : "შენახვა"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
