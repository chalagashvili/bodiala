import { priceBasis, adjustedPrice } from "@/lib/priceBasis";
import { Photo } from "@/components/ui/Photo";
import { type SyntheticEvent, useState } from "react";
import { Check, CheckCircle2, Download, ExternalLink, Link2, Share2, Sparkles, Zap } from "lucide-react";
import type { Tour } from "@/types/tour";
import type { NovatourImportedPreview } from "@/lib/novatour";

const SAMPLE_NOVATOUR_URL =
  "https://novatour.ge/research/?N4IgMghgdg5grhGBTEAuEBrCIA0IDKSAzkQJYD2UAkgCZoCMADAJzMBsjA7G3gILJQAxgE9aaNvQAskvABUAFkgC2KdIIA2EEqUFhSMeQBcQAXyA";

interface NovatourImporterTabProps {
  defaultMarkup: number;
  onImported: (tour: Tour) => void;
  onOpenSocialStudio?: (tour: Tour) => void;
}

export function NovatourImporterTab({
  defaultMarkup,
  onImported,
  onOpenSocialStudio,
}: NovatourImporterTabProps) {
  const [url, setUrl] = useState("");
  const [markupMode, setMarkupMode] = useState<"flat" | "percent">("flat");
  const [markupGel, setMarkupGel] = useState(defaultMarkup);
  const [oldPriceDiscountPct, setOldPriceDiscountPct] = useState(15);
  const [autoFeatureInPortal, setAutoFeatureInPortal] = useState(false);
  const [isFlashDeal, setIsFlashDeal] = useState(true);

  const [publishing, setPublishing] = useState(false);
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
    if (!res.ok) throw new Error(json.error || "იმპორტი ვერ მოხერხდა");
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
      setError(err instanceof Error ? err.message : "ბმულის წაკითხვა ვერ მოხერხდა");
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
      setError(err instanceof Error ? err.message : "გამოქვეყნება ვერ მოხერხდა");
    } finally {
      setOneClickLoading(false);
    }
  };

  const buildDraftPayload = (p: NovatourImportedPreview): Tour => {
    const base = p.tourDraft;
    const customTitle = editedTitles[base.id]?.trim() || base.titleKa || base.titleEn;
    const customMarkup = editedMarkups[base.id] ?? base.markupGel;
    const coverIdx = selectedCovers[base.id] ?? 0;
    const orderedImages =
      coverIdx > 0 && base.images[coverIdx]
        ? [base.images[coverIdx], ...base.images.filter((_, i) => i !== coverIdx)]
        : base.images;

    return {
      ...base,
      id: `tour-nova-${p.sessionId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      titleEn: base.titleEn || customTitle,
      titleKa: customTitle,
      ...adjustedPrice(base, Math.max(0, customMarkup)),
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
    if (!res.ok) throw Error("ტურის გამოქვეყნება ვერ მოხერხდა.");
    {
      const json = (await res.json()) as { tour: Tour };
      setPublishedTours((prev) => ({ ...prev, [preview.tourDraft.id]: json.tour }));
      onImported(json.tour);
    }
  };

  const publish = async (only?: NovatourImportedPreview) => {
    if (publishing) return;
    const toPublish = only
      ? [only]
      : previews.filter((p) => selectedMap[p.tourDraft.id] && !publishedTours[p.tourDraft.id]);
    setPublishing(true);
    setError("");
    try {
      for (const item of toPublish) await handlePublishPreview(item);
    } catch {
      setError("გამოქვეყნება ვერ მოხერხდა. გადაამოწმე არჩეული შეთავაზებები.");
    } finally {
      setPublishing(false);
    }
  };

  const selectedCount = previews.filter(
    (p) => selectedMap[p.tourDraft.id] && !publishedTours[p.tourDraft.id],
  ).length;

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white p-6 sm:p-8 border border-ink/8 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-accent">NOVATOUR.GE</span>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-ink">ტურების იმპორტი</h2>
            <p className="mt-1 text-sm text-muted max-w-2xl">
              ჩასვი საძიებო ბმული{" "}
              <code className="text-xs bg-soft px-1.5 py-0.5 rounded">novatour.ge/research/?...</code> და
              მიუთითე ფასნამატი. შეგიძლია ჯერ ნახო 16-მდე შეთავაზება ან პირდაპირ გამოაქვეყნო პირველი ტური.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUrl(SAMPLE_NOVATOUR_URL)}
            className="rounded-full bg-soft hover:bg-[#EAE2D4] px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
          >
            შარმ-ელ-შეიხის მაგალითი
          </button>
        </div>

        <form onSubmit={handleFetch} className="mt-6 space-y-4">
          <div>
            <label htmlFor="import-url" className="block text-xs font-bold text-muted mb-1.5">
              Novatour-ის ბმული
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-ink/15 bg-[#FBF9F5] px-4 py-2.5">
              <Link2 className="w-4 h-4 text-accent shrink-0" />
              <input
                required
                id="import-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://novatour.ge/research/?N4Ig..."
                className="w-full bg-transparent text-xs text-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-soft/85 p-4 border border-ink/8 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMarkupMode("flat");
                    setMarkupGel(defaultMarkup);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    markupMode === "flat"
                      ? "bg-ink text-white border-ink"
                      : "bg-white text-muted border-ink/10"
                  }`}
                >
                  თანხა (₾)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMarkupMode("percent");
                    setMarkupGel(10);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    markupMode === "percent"
                      ? "bg-ink text-white border-ink"
                      : "bg-white text-muted border-ink/10"
                  }`}
                >
                  პროცენტი (%)
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-ink mb-1">
                  <span>სააგენტოს ფასნამატი</span>
                  <span className="text-accent">
                    {markupMode === "flat" ? `+${markupGel} ₾` : `+${markupGel}%`}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="სააგენტოს ფასნამატი"
                  min={markupMode === "flat" ? 50 : 5}
                  max={markupMode === "flat" ? 1500 : 35}
                  step={1}
                  value={markupGel}
                  onChange={(e) => setMarkupGel(Number(e.target.value))}
                  className="w-full accent-accent cursor-pointer"
                />
                {markupMode === "flat" && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {[150, 300, 500, 800, 1000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setMarkupGel(amt)}
                        className={`px-2 py-0.5 rounded-full text-xs font-bold cursor-pointer ${
                          markupGel === amt ? "bg-accent text-white" : "bg-white text-muted"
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
                  <span className="font-semibold text-muted">ფასდაკლება (%)</span>
                  <div className="flex gap-1">
                    {[0, 15, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setOldPriceDiscountPct(pct)}
                        className={`px-2 py-0.5 rounded-full text-xs font-bold cursor-pointer ${
                          oldPriceDiscountPct === pct ? "bg-ink text-white" : "bg-white text-muted"
                        }`}
                      >
                        {pct === 0 ? "გარეშე" : `-${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs font-semibold text-ink">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isFlashDeal}
                      onChange={(e) => setIsFlashDeal(e.target.checked)}
                      className="accent-accent"
                    />
                    <span>სპეციალური ფასი</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoFeatureInPortal}
                      onChange={(e) => setAutoFeatureInPortal(e.target.checked)}
                      className="accent-sea"
                    />
                    <span>მთავარ გვერდზე ჩვენება</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-ink/8 flex flex-wrap items-center justify-end gap-3">
              <button
                type="submit"
                disabled={loading || oneClickLoading || publishing || !url.trim()}
                className="inline-flex items-center gap-2 rounded-full bg-ink hover:bg-[#2b2724] disabled:opacity-60 text-white px-5 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#F6AC96]" />
                <span>{loading ? "იტვირთება…" : "შეთავაზებების ნახვა"}</span>
              </button>

              <button
                type="button"
                disabled={loading || oneClickLoading || publishing || !url.trim()}
                onClick={handleOneClickPublishTop}
                className="inline-flex items-center gap-2 rounded-full bg-accent hover:bg-accent-deep disabled:opacity-60 text-white px-6 py-2.5 text-xs font-semibold shadow-sm cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>{oneClickLoading ? "ქვეყნდება…" : "პირველი ტურის გამოქვეყნება"}</span>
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
              <span className="text-xs font-bold text-sea">
                Decoded {previews.length} შეთავაზება · სესია №{previews[0]?.sessionId}
              </span>
            )}

            {selectedCount > 0 && (
              <button
                type="button"
                disabled={publishing}
                onClick={() => publish()}
                className="inline-flex items-center gap-2 rounded-full bg-ink hover:bg-accent text-white px-5 py-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>არჩეულის გამოქვეყნება ({selectedCount})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {previews.map((p) => {
              const t = p.tourDraft;
              const published = publishedTours[t.id];
              const isSelected = Boolean(selectedMap[t.id]);
              const coverIdx = selectedCovers[t.id] ?? 0;
              const currentTitle = editedTitles[t.id] ?? (t.titleKa || t.titleEn);
              const currentMarkup = editedMarkups[t.id] ?? t.markupGel;
              const pairTotal = t.baseOperatorPriceGel + currentMarkup;
              const pp = Math.round(pairTotal / priceBasis(t));

              return (
                <div
                  key={t.id}
                  className="rounded-[24px] bg-white p-5 border border-ink/8 shadow-card flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      <Photo
                        sizes="112px"
                        src={t.images[coverIdx] || t.images[0]}
                        alt={currentTitle}
                        className="w-28 h-28 rounded-2xl object-cover bg-[#EFE9DF] shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-sea cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) =>
                                setSelectedMap((prev) => ({
                                  ...prev,
                                  [t.id]: e.target.checked,
                                }))
                              }
                              className="accent-accent"
                            />
                            <span>
                              სესია №{p.sessionId} · {p.liveFetched ? "აქტიური შეთავაზება" : "შაბლონი"}
                            </span>
                          </label>
                          <span className="rounded-full bg-sea text-white px-2 py-0.5 text-xs font-bold">
                            {t.bookingRating.toFixed(1)} ★
                          </span>
                        </div>

                        <input
                          type="text"
                          aria-label="ტურის სათაური"
                          value={currentTitle}
                          onChange={(e) => setEditedTitles((prev) => ({ ...prev, [t.id]: e.target.value }))}
                          className="w-full font-serif text-xl font-semibold text-ink bg-[#FAF7F2] rounded-lg px-2.5 py-1 border border-ink/8"
                        />

                        <p className="text-xs text-muted truncate">{t.subtitleKa || t.subtitleEn}</p>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-muted">
                            თვითღირებულება <strong>{t.baseOperatorPriceGel.toLocaleString()}₾</strong>
                          </span>
                          <label className="inline-flex items-center gap-1 text-accent">
                            <span>+</span>
                            <input
                              type="number"
                              min={0}
                              aria-label="ტურის ფასნამატი"
                              value={currentMarkup}
                              onChange={(e) =>
                                setEditedMarkups((prev) => ({
                                  ...prev,
                                  [t.id]: Math.max(0, Number(e.target.value)),
                                }))
                              }
                              className="w-16 rounded-md border border-accent/40 px-1.5 py-0.5 text-xs font-bold text-accent"
                            />
                            <span>₾</span>
                          </label>
                          <span className="rounded-md bg-soft px-2 py-0.5 font-bold text-ink">
                            {priceBasis(t)} მგზავრზე {pairTotal.toLocaleString()}₾ ({pp.toLocaleString()}₾ ერთ
                            ადამიანზე)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Visual AVIF Gallery Picker */}
                    {t.images.length > 1 && (
                      <div className="mt-3">
                        <div className="text-xs text-muted mb-1.5">
                          აირჩიე მთავარი ფოტო ({t.images.length} ფოტო)
                        </div>
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {t.images.slice(0, 8).map((imgUrl, idx) => (
                            <button
                              key={imgUrl + idx}
                              type="button"
                              onClick={() => setSelectedCovers((prev) => ({ ...prev, [t.id]: idx }))}
                              className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                                coverIdx === idx
                                  ? "border-accent"
                                  : "border-transparent opacity-70 hover:opacity-100"
                              }`}
                            >
                              <Photo
                                sizes="80px"
                                src={imgUrl}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                              {coverIdx === idx && (
                                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-accent text-white flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-ink/8 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={t.bookingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sea"
                    >
                      <span>ჯავშნის ბმული</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    {published ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          გამოქვეყნდა
                        </span>
                        <a
                          href={`/tours/${published.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-soft px-3 py-1.5 text-xs font-semibold text-ink"
                        >
                          <span>ტურის ნახვა</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        {onOpenSocialStudio && (
                          <button
                            type="button"
                            onClick={() => onOpenSocialStudio(published)}
                            className="inline-flex items-center gap-1 rounded-full bg-accent text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <Share2 className="w-3 h-3" />
                            <span>სოციალური ქსელები</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={publishing}
                        onClick={() => publish(p)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-ink hover:bg-accent text-white px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>გამოქვეყნება</span>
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
