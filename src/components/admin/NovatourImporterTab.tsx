import { type SyntheticEvent, useState } from "react";
import {
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Link2,
  Share2,
  Sparkles,
  Zap,
} from "lucide-react";
import type { Tour } from "@/types/tour";
import type { NovatourImportedPreview } from "@/lib/novatour";

const SAMPLE_NOVATOUR_URL =
  "https://novatour.ge/research/?N4IgMghgdg5grhGBTEAuEBrCIA0IDKSAzkQJYD2UAkgCZoCMADAJzMBsjA7G3gILJQAxgE9aaNvQAskvABUAFkgC2KdIIA2EEqUFhSMeQBcQAXyA";

interface NovatourImporterTabProps {
  onImported: (tour: Tour) => void;
  onOpenSocialStudio?: (tour: Tour) => void;
}

export function NovatourImporterTab({
  onImported,
  onOpenSocialStudio,
}: NovatourImporterTabProps) {
  const [url, setUrl] = useState(SAMPLE_NOVATOUR_URL);
  const [markupMode, setMarkupMode] = useState<"flat" | "percent">("flat");
  const [markupGel, setMarkupGel] = useState(350);
  const [oldPriceDiscountPct, setOldPriceDiscountPct] = useState(15);
  const [autoFeatureInPortal, setAutoFeatureInPortal] = useState(false);
  const [isFlashDeal, setIsFlashDeal] = useState(true);

  const [loading, setLoading] = useState(false);
  const [oneClickLoading, setOneClickLoading] = useState(false);
  const [error, setError] = useState("");
  const [previews, setPreviews] = useState<NovatourImportedPreview[]>([]);
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({});
  const [publishedTours, setPublishedTours] = useState<Record<string, Tour>>({});
  const [editedTitles, setEditedTitles] = useState<Record<string, string>>({});
  const [editedMarkups, setEditedMarkups] = useState<Record<string, number>>({});
  const [selectedCovers, setSelectedCovers] = useState<Record<string, number>>({});

  const fetchOrPublish = async (publishNow: boolean) => {
    const res = await fetch("/api/admin/novatour-import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        markupGel,
        markupMode,
        oldPriceDiscountPct,
        autoFeatureInPortal,
        isFlashDeal,
        publishNow,
      }),
    });
    const json = (await res.json()) as {
      error?: string;
      previews?: NovatourImportedPreview[];
      saved?: Tour;
      savedTours?: Tour[];
    };
    if (!res.ok) throw new Error(json.error || "Import failed");
    return json;
  };

  const handleFetch = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setPreviews([]);
    try {
      const json = await fetchOrPublish(false);
      const list = json.previews || [];
      setPreviews(list);
      const sel: Record<string, boolean> = {};
      list.forEach((p, idx) => {
        if (idx === 0) sel[p.tourDraft.id] = true;
      });
      setSelectedMap(sel);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decode Novatour URL");
    } finally {
      setLoading(false);
    }
  };

  const handleOneClickPublishTop = async () => {
    if (!url.trim()) return;
    setOneClickLoading(true);
    setError("");
    try {
      const json = await fetchOrPublish(true);
      const list = json.previews || [];
      setPreviews(list);
      if (json.saved && list[0]) {
        setPublishedTours((prev) => ({
          ...prev,
          [list[0].tourDraft.id]: json.saved!,
        }));
        onImported(json.saved);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "1-Click publish failed");
    } finally {
      setOneClickLoading(false);
    }
  };

  const buildDraftPayload = (p: NovatourImportedPreview): Tour => {
    const base = p.tourDraft;
    const customTitle = editedTitles[base.id] ?? base.titleEn;
    const customMarkup = editedMarkups[base.id] ?? base.markupGel;
    const coverIdx = selectedCovers[base.id] ?? 0;
    const orderedImages =
      coverIdx > 0 && base.images[coverIdx]
        ? [
            base.images[coverIdx],
            ...base.images.filter((_, i) => i !== coverIdx),
          ]
        : base.images;
    const pairTotal = base.baseOperatorPriceGel + customMarkup;
    const perPerson = Math.round(pairTotal / 2);

    return {
      ...base,
      id: `tour-nova-${p.sessionId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      titleEn: customTitle,
      titleKa: customTitle,
      markupGel: customMarkup,
      pricePerPersonGel: perPerson,
      groupPricing: {
        solo: Math.round(perPerson * 1.35),
        pair: pairTotal,
        friends4: pairTotal * 2,
        family2plus2: pairTotal * 2,
      },
      images: orderedImages,
    };
  };

  const handlePublishPreview = async (preview: NovatourImportedPreview) => {
    const payload = buildDraftPayload(preview);
    const res = await fetch("/api/admin/tours", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const json = (await res.json()) as { tour: Tour };
      setPublishedTours((prev) => ({ ...prev, [preview.tourDraft.id]: json.tour }));
      onImported(json.tour);
    }
  };

  const handleBulkPublish = async () => {
    const toPublish = previews.filter(
      (p) => selectedMap[p.tourDraft.id] && !publishedTours[p.tourDraft.id]
    );
    for (const item of toPublish) {
      await handlePublishPreview(item);
    }
  };

  const selectedCount = previews.filter(
    (p) => selectedMap[p.tourDraft.id] && !publishedTours[p.tourDraft.id]
  ).length;

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white p-6 sm:p-8 border border-[#1A1816]/8 shadow-modern-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#DF5A38]">
              1-CLICK OPERATOR SYNC · NOVATOUR.GE
            </span>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#1A1816]">
              Novatour Research Link Importer
            </h2>
            <p className="mt-1 text-sm text-[#6B6258] max-w-2xl">
              Paste any shared{" "}
              <code className="font-mono text-xs bg-[#F6F2EB] px-1.5 py-0.5 rounded">
                novatour.ge/research/?...
              </code>{" "}
              link. Decode up to 16 live hotels with AVIF galleries, apply your +100₾ to +1,000₾ markup, or 1-click publish the top result straight to Bodiala.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUrl(SAMPLE_NOVATOUR_URL)}
            className="rounded-full bg-[#F6F2EB] hover:bg-[#EAE2D4] px-4 py-2 text-xs font-semibold text-[#1A1816] cursor-pointer"
          >
            Load Sample Sharm Link
          </button>
        </div>

        <form onSubmit={handleFetch} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#6B6258] mb-1.5">
              Novatour Research URL
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-[#1A1816]/15 bg-[#FBF9F5] px-4 py-2.5">
              <Link2 className="w-4 h-4 text-[#DF5A38] shrink-0" />
              <input
                required
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://novatour.ge/research/?N4Ig..."
                className="w-full bg-transparent font-mono text-xs text-[#1A1816] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#F6F2EB]/85 p-4 border border-[#1A1816]/8 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMarkupMode("flat");
                    setMarkupGel(350);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    markupMode === "flat"
                      ? "bg-[#1A1816] text-white border-[#1A1816]"
                      : "bg-white text-[#6B6258] border-[#1A1816]/10"
                  }`}
                >
                  Flat Markup (+₾)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMarkupMode("percent");
                    setMarkupGel(10);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    markupMode === "percent"
                      ? "bg-[#1A1816] text-white border-[#1A1816]"
                      : "bg-white text-[#6B6258] border-[#1A1816]/10"
                  }`}
                >
                  Percentage (+%)
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#1A1816] mb-1">
                  <span>Agency Markup</span>
                  <span className="font-mono text-[#DF5A38]">
                    {markupMode === "flat" ? `+${markupGel} ₾` : `+${markupGel}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={markupMode === "flat" ? 100 : 5}
                  max={markupMode === "flat" ? 1000 : 35}
                  step={markupMode === "flat" ? 50 : 1}
                  value={markupGel}
                  onChange={(e) => setMarkupGel(Number(e.target.value))}
                  className="w-full accent-[#DF5A38] cursor-pointer"
                />
                {markupMode === "flat" && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {[150, 300, 500, 800, 1000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setMarkupGel(amt)}
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold cursor-pointer ${
                          markupGel === amt
                            ? "bg-[#DF5A38] text-white"
                            : "bg-white text-[#6B6258]"
                        }`}
                      >
                        +{amt}₾
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#6B6258]">Compare Discount %:</span>
                  <div className="flex gap-1">
                    {[0, 15, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setOldPriceDiscountPct(pct)}
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold cursor-pointer ${
                          oldPriceDiscountPct === pct
                            ? "bg-[#1A1816] text-white"
                            : "bg-white text-[#6B6258]"
                        }`}
                      >
                        {pct === 0 ? "Off" : `-${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#1A1816]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isFlashDeal}
                      onChange={(e) => setIsFlashDeal(e.target.checked)}
                      className="accent-[#DF5A38]"
                    />
                    <span>Flash Deal</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoFeatureInPortal}
                      onChange={(e) => setAutoFeatureInPortal(e.target.checked)}
                      className="accent-[#1C6DD0]"
                    />
                    <span>Feature in 3D Portal</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-[#1A1816]/8 flex flex-wrap items-center justify-end gap-3">
              <button
                type="submit"
                disabled={loading || oneClickLoading}
                className="inline-flex items-center gap-2 rounded-full bg-[#1A1816] hover:bg-[#2b2724] disabled:opacity-60 text-white px-5 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#F6AC96]" />
                <span>{loading ? "Fetching Live JSON..." : "Decode & Preview All"}</span>
              </button>

              <button
                type="button"
                disabled={loading || oneClickLoading}
                onClick={handleOneClickPublishTop}
                className="inline-flex items-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] disabled:opacity-60 text-white px-6 py-2.5 text-xs font-semibold shadow-sm cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>
                  {oneClickLoading
                    ? "Publishing Top Match..."
                    : "1-Click Decode & Publish Top Listing"}
                </span>
              </button>
            </div>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Preview Cards */}
      {previews.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {previews[0]?.notice ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
                {previews[0].notice}
              </div>
            ) : (
              <span className="font-mono text-xs font-bold text-[#1C6DD0]">
                Decoded {previews.length} live Novatour package(s) · Session #{previews[0]?.sessionId}
              </span>
            )}

            {selectedCount > 0 && (
              <button
                type="button"
                onClick={handleBulkPublish}
                className="inline-flex items-center gap-2 rounded-full bg-[#1A1816] hover:bg-[#DF5A38] text-white px-5 py-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Publish Selected ({selectedCount})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {previews.map((p) => {
              const t = p.tourDraft;
              const published = publishedTours[t.id];
              const isSelected = Boolean(selectedMap[t.id]);
              const coverIdx = selectedCovers[t.id] ?? 0;
              const currentTitle = editedTitles[t.id] ?? t.titleEn;
              const currentMarkup = editedMarkups[t.id] ?? t.markupGel;
              const pairTotal = t.baseOperatorPriceGel + currentMarkup;
              const pp = Math.round(pairTotal / 2);

              return (
                <div
                  key={t.id}
                  className="rounded-[24px] bg-white p-5 border border-[#1A1816]/8 shadow-modern-card flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      <img
                        src={t.images[coverIdx] || t.images[0]}
                        alt={currentTitle}
                        className="w-28 h-28 rounded-2xl object-cover bg-[#EFE9DF] shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#1C6DD0] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) =>
                                setSelectedMap((prev) => ({
                                  ...prev,
                                  [t.id]: e.target.checked,
                                }))
                              }
                              className="accent-[#DF5A38]"
                            />
                            <span>
                              SESSION #{p.sessionId} · {p.liveFetched ? "LIVE FEED" : "TEMPLATE"}
                            </span>
                          </label>
                          <span className="rounded-full bg-[#1C6DD0] text-white px-2 py-0.5 font-mono text-[10px] font-bold">
                            {t.bookingRating.toFixed(1)} ★
                          </span>
                        </div>

                        <input
                          type="text"
                          value={currentTitle}
                          onChange={(e) =>
                            setEditedTitles((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                          className="w-full font-serif text-xl font-semibold text-[#1A1816] bg-[#FAF7F2] rounded-lg px-2.5 py-1 border border-[#1A1816]/8"
                        />

                        <p className="text-xs text-[#6B6258] truncate">{t.subtitleEn}</p>

                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                          <span className="text-[#6B6258]">
                            Net: <strong>{t.baseOperatorPriceGel.toLocaleString()}₾</strong>
                          </span>
                          <label className="inline-flex items-center gap-1 text-[#DF5A38]">
                            <span>+</span>
                            <input
                              type="number"
                              value={currentMarkup}
                              onChange={(e) =>
                                setEditedMarkups((prev) => ({
                                  ...prev,
                                  [t.id]: Number(e.target.value),
                                }))
                              }
                              className="w-16 rounded-md border border-[#DF5A38]/40 px-1.5 py-0.5 text-xs font-bold text-[#DF5A38]"
                            />
                            <span>₾</span>
                          </label>
                          <span className="rounded-md bg-[#F6F2EB] px-2 py-0.5 font-bold text-[#1A1816]">
                            Pair: {pairTotal.toLocaleString()}₾ ({pp.toLocaleString()}₾ pp)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Visual AVIF Gallery Picker */}
                    {t.images.length > 1 && (
                      <div className="mt-3">
                        <div className="font-mono text-[10px] text-[#6B6258] mb-1.5">
                          PICK COVER PHOTO ({t.images.length} AVAILABLE):
                        </div>
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {t.images.slice(0, 8).map((imgUrl, idx) => (
                            <button
                              key={imgUrl + idx}
                              type="button"
                              onClick={() =>
                                setSelectedCovers((prev) => ({ ...prev, [t.id]: idx }))
                              }
                              className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                                coverIdx === idx
                                  ? "border-[#DF5A38]"
                                  : "border-transparent opacity-70 hover:opacity-100"
                              }`}
                            >
                              <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                              {coverIdx === idx && (
                                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#DF5A38] text-white flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#1A1816]/8 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={t.bookingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C6DD0]"
                    >
                      <span>Booking Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    {published ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          Published!
                        </span>
                        <a
                          href={`/tours/${published.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#F6F2EB] px-3 py-1.5 text-xs font-semibold text-[#1A1816]"
                        >
                          <span>Live Page</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        {onOpenSocialStudio && (
                          <button
                            type="button"
                            onClick={() => onOpenSocialStudio(published)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#DF5A38] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <Share2 className="w-3 h-3" />
                            <span>Social Studio</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePublishPreview(p)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1816] hover:bg-[#DF5A38] text-white px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>1-Click Create Listing</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
