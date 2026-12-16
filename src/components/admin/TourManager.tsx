import { adjustedPrice, priceBasis } from "@/lib/priceBasis";
import { useState } from "react";
import { Menu } from "@base-ui/react/menu";
import {
  ArrowUpRight,
  ChevronDown,
  Copy,
  CopyPlus,
  Eye,
  EyeOff,
  Ellipsis,
  Import,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { AgencySettings, Tour } from "@/types/tour";
import { Dropdown, choicesFrom } from "@/components/ui/Dropdown";
import { Photo } from "@/components/ui/Photo";
import { cover, monthLabel } from "@/lib/i18n";
import { generateGeorgianFacebookPost } from "./fbGenerator";
import {
  StudioDialog,
  ConfirmDelete,
  Empty,
  Pager,
  pageSize,
  SearchBox,
  Tabs,
  type Notify,
} from "./StudioUI";
import { api, categories, matches, money } from "./studio";

const sortLabels = {
  default: "სტანდარტული",
  recent: "ბოლო ცვლილებით",
  newest: "ჯერ ახალი",
  cheap: "ფასი ზრდადობით",
  expensive: "ფასი კლებადობით",
  markup: "მაღალი ფასნამატი",
  days: "ხანგრძლივობით",
  name: "სათაურით (ა–ჰ)",
};
type Sort = keyof typeof sortLabels;
const defaultFilters = { airport: "", source: "", country: "", category: "", month: "", min: "", max: "" };
type View = "all" | "published" | "draft" | "featured";
type Props = {
  tours: Tour[];
  settings: AgencySettings;
  notify: Notify;
  onSave: (tour: Partial<Tour>) => Promise<void>;
  onEdit: (t: Partial<Tour>) => void;
  onSocial: (tour: Tour) => void;
  onUpdate: (tour: Tour) => void;
  onImport: () => void;
  onRemove: (id: string) => void;
};
export function TourManager({
  tours,
  settings,
  notify,
  onUpdate,
  onImport,
  onEdit,
  onSocial,
  onSave,
  onRemove,
}: Props) {
  const [view, setView] = useState<View>("all");
  const [sort, setSort] = useState<Sort>("default");
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(false);
  const [filters, setFilters] = useState(defaultFilters);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState("");
  const [pricing, setPricing] = useState<Tour | null>(null);
  const [deleting, setDeleting] = useState<Tour | null>(null);
  const categoriesList = choicesFrom({ "": "ყველა კატეგორია", ...categories });
  const filterCount = Object.values(filters).filter((x) => x !== "").length;
  const countries = [...new Set(tours.map((t) => t.countryKa || t.countryEn).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "ka"),
  );
  const months = [...new Set(tours.flatMap((t) => t.monthlyPrices.map((m) => m.month.slice(0, 7))))].sort();
  const setFilter = (key: keyof typeof filters) => (value: string) => {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  };
  function reset() {
    setFilters(defaultFilters);
    setQuery("");
    setPage(0);
    setView("all");
    setSort("default");
  }
  const filtered = tours.filter(
    (t) =>
      matches(
        query,
        t.titleKa,
        t.titleEn,
        t.countryKa,
        t.countryEn,
        t.destinationCityKa,
        t.destinationCityEn,
        t.hotelTiers.map((h) => h.name).join(" "),
        t.departureAirports.join(" "),
        t.tags.join(" "),
      ) &&
      (!filters.source || t.source === filters.source) &&
      (!filters.country || (t.countryKa || t.countryEn) === filters.country) &&
      (!filters.category || t.category === filters.category) &&
      (!filters.airport || t.departureAirports.some((a) => a === filters.airport)) &&
      (!filters.month || t.monthlyPrices.some((m) => m.month.startsWith(filters.month))) &&
      (filters.min === "" || t.pricePerPersonGel >= Number(filters.min)) &&
      (filters.max === "" || t.pricePerPersonGel <= Number(filters.max)),
  );
  const results = filtered
    .filter((t) => view === "all" || (view === "featured" ? t.featuredInPortal : t.status === view))
    .sort((a, b) => {
      switch (sort) {
        case "recent":
          return b.updatedAt.localeCompare(a.updatedAt);
        case "newest":
          return b.createdAt.localeCompare(a.createdAt);
        case "cheap":
          return a.pricePerPersonGel - b.pricePerPersonGel;
        case "expensive":
          return b.pricePerPersonGel - a.pricePerPersonGel;
        case "markup":
          return b.markupGel - a.markupGel;
        case "name":
          return a.titleKa.localeCompare(b.titleKa, "ka");
        case "days":
          return a.days - b.days;
        default:
          return (
            Number(b.featuredInPortal) - Number(a.featuredInPortal) ||
            a.portalOrder - b.portalOrder ||
            b.createdAt.localeCompare(a.createdAt)
          );
      }
    });
  const current = Math.max(0, Math.min(page, Math.ceil(results.length / pageSize) - 1));
  async function run(t: Tour, action: "copy" | "clone" | "toggle" | "feature" | "sync") {
    if (busy) return;
    setBusy(t.id);
    try {
      if (action === "copy") {
        await navigator.clipboard.writeText(generateGeorgianFacebookPost(t, settings, location.origin));
        notify("პოსტის ტექსტი დაკოპირდა");
      } else if (action === "clone") {
        const { tour } = await api<{ tour: Tour }>(
          "tours/" + encodeURIComponent(t.id) + "/duplicate",
          "POST",
        );
        onUpdate(tour);
        reset();
        setView("draft");
        setSort("newest");
        notify("ასლი შენახულია მონახაზად");
      } else if (action === "sync") {
        const { tour, liveUpdated } = await api<{ tour: Tour; liveUpdated: boolean }>(
          "novatour-resync",
          "POST",
          { tourId: t.id },
        );
        if (!liveUpdated) throw Error("ფასი არ განახლებულა. გადაამოწმე Novatour-ის ბმული.");
        onUpdate(tour);
        notify("ფასი განახლდა");
      } else if (action === "toggle") {
        await onSave({ id: t.id, status: t.status === "published" ? "draft" : "published" });
        notify(t.status === "published" ? "ტური გადატანილია მონახაზებში" : "ტური გამოქვეყნდა");
      } else {
        await onSave({ id: t.id, featuredInPortal: !t.featuredInPortal });
        notify(t.featuredInPortal ? "ტური ამოღებულია რჩეულებიდან" : "ტური დაემატა რჩეულებს");
      }
    } catch (err) {
      notify(
        action === "copy"
          ? "კოპირება ვერ მოხერხდა"
          : err instanceof Error
            ? err.message
            : "ცვლილება ვერ შეინახა",
        true,
      );
    } finally {
      setBusy("");
    }
  }
  const add = () => onEdit({ markupGel: settings.defaultMarkupGel, status: "draft" });
  return (
    <>
      <div className="st-title">
        <h1>ტურები</h1>
        <div className="st-actions">
          <button className="st-btn" onClick={onImport}>
            <Import size={17} />
            Novatour
          </button>
          <button className="st-btn primary" onClick={add}>
            <Plus size={18} />
            ტურის დამატება
          </button>
        </div>
      </div>
      <Tabs<View>
        value={view}
        onChange={(next) => {
          setView(next);
          setPage(0);
        }}
        items={[
          ["all", "ყველა", filtered.length],
          ["published", "საიტზე", filtered.filter((t) => t.status === "published").length],
          ["draft", "მონახაზები", filtered.filter((t) => t.status === "draft").length],
          ["featured", "რჩეული", filtered.filter((t) => t.featuredInPortal).length],
        ]}
      />
      <div className="st-tools">
        <SearchBox
          label="ტური, ქალაქი ან სასტუმრო"
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(0);
          }}
        />
        <button className="st-btn st-filter" aria-expanded={show} onClick={() => setShow(!show)}>
          <SlidersHorizontal size={16} />
          ფილტრი{filterCount > 0 && " · " + filterCount}
          <ChevronDown size={14} />
        </button>
        <Dropdown
          hideLabel
          label="ტურების დალაგება"
          items={choicesFrom(sortLabels)}
          value={sort}
          onChange={(v) => {
            setSort(v);
            setPage(0);
          }}
        />
      </div>
      {show && (
        <div className="st-filter-panel">
          <Dropdown
            label="ქვეყანა"
            items={[
              { value: "", label: "ყველა ქვეყანა" },
              ...countries.map((value) => ({ value, label: value })),
            ]}
            value={filters.country}
            onChange={setFilter("country")}
          />
          <Dropdown
            label="გამგზავრება"
            items={choicesFrom({ "": "ორივე ქალაქი", TBS: "თბილისი", KUT: "ქუთაისი" })}
            value={filters.airport}
            onChange={setFilter("airport")}
          />
          <Dropdown
            label="თვე"
            items={[
              { value: "", label: "ყველა თვე" },
              ...months.map((value) => ({ value, label: monthLabel(value, "ka") })),
            ]}
            value={filters.month}
            onChange={setFilter("month")}
          />
          <Dropdown
            label="კატეგორია"
            items={categoriesList}
            value={filters.category}
            onChange={setFilter("category")}
          />
          <Dropdown
            label="წყარო"
            value={filters.source}
            items={choicesFrom({ "": "ყველა წყარო", manual: "ხელით დამატებული", novatour: "Novatour" })}
            onChange={setFilter("source")}
          />
          <label>
            ფასი (₾) · მინ.
            <input
              min={0}
              type="number"
              inputMode="numeric"
              placeholder="0"
              value={filters.min}
              onChange={(e) => setFilter("min")(e.target.value)}
            />
          </label>
          <label>
            ფასი (₾) · მაქს.
            <input
              min={0}
              type="number"
              inputMode="numeric"
              placeholder="∞"
              value={filters.max}
              onChange={(e) => setFilter("max")(e.target.value)}
            />
          </label>
          <button
            className="st-btn"
            disabled={!filterCount}
            onClick={() => {
              setFilters(defaultFilters);
              setPage(0);
            }}
          >
            გასუფთავება
          </button>
        </div>
      )}
      {!show && filterCount > 0 && (
        <button
          className="st-reset"
          onClick={() => {
            setFilters(defaultFilters);
            setPage(0);
          }}
        >
          <X size={14} />
          ფილტრების გასუფთავება
        </button>
      )}
      <div className="st-list">
        <div className="st-grid st-head" aria-hidden="true">
          <span>ტური</span>
          <span>გამგზავრება</span>
          <span title="ფასი ერთ ადამიანზე">ფასი (₾)</span>
          <span>ფასნამატი</span>
          <span>სტატუსი</span>
          <span />
        </div>
        {results.slice(current * pageSize, (current + 1) * pageSize).map((t) => {
          const name = t.titleKa || t.titleEn;
          const published = t.status === "published";
          const origin = t.departureAirports.map((a) => (a === "KUT" ? "ქუთაისი" : "თბილისი")).join(" / ");
          return (
            <article key={t.id} className="st-grid st-tour" aria-busy={busy === t.id}>
              <button className="st-tour-main" onClick={() => onEdit(t)} title={name}>
                <Photo src={cover(t)} sizes="80px" width={80} height={58} alt="" />
                <span>
                  <strong>{name}</strong>
                  <small>
                    {t.countryKa || t.countryEn} · {t.nights} ღამე
                    <span className="st-origin-inline"> · {origin}</span>
                  </small>
                </span>
              </button>
              <div className="st-origin">
                <span>{origin}</span>
                <small>{t.days} დღე</small>
              </div>
              <strong className="st-price">{money(t.pricePerPersonGel)}</strong>
              <button className="st-margin" title="ფასნამატის შეცვლა" onClick={() => setPricing(t)}>
                +{money(t.markupGel)}
              </button>
              <div className="st-status">
                <span className="st-badge" data-status={t.status}>
                  {published ? "გამოქვეყნებული" : "მონახაზი"}
                </span>
              </div>
              <div className="st-row-tools">
                <button
                  className="st-icon st-star"
                  aria-label="რჩეული ტური"
                  title="მთავარი გვერდის რჩეული"
                  disabled={!!busy}
                  aria-pressed={t.featuredInPortal}
                  onClick={() => run(t, "feature")}
                >
                  <Star size={17} fill={t.featuredInPortal ? "currentColor" : "none"} />
                </button>
                <button
                  className="st-icon st-edit"
                  aria-label="რედაქტირება"
                  title="რედაქტირება"
                  disabled={!!busy}
                  onClick={() => onEdit(t)}
                >
                  <Pencil size={16} />
                </button>
                <Menu.Root modal={false}>
                  <Menu.Trigger disabled={!!busy} className="st-icon" aria-label={"ქმედებები · " + name}>
                    <Ellipsis size={21} />
                  </Menu.Trigger>
                  <Menu.Portal>
                    <Menu.Positioner className="st-position" sideOffset={5} align="end" collisionPadding={10}>
                      <Menu.Popup className="st-menu">
                        {published && (
                          <Menu.LinkItem href={"/tours/" + t.slug} target="_blank" rel="noopener">
                            <ArrowUpRight />
                            საიტზე ნახვა
                          </Menu.LinkItem>
                        )}
                        <Menu.Item onClick={() => onEdit(t)}>
                          <Pencil />
                          რედაქტირება
                        </Menu.Item>
                        <Menu.Item onClick={() => setPricing(t)}>
                          <SlidersHorizontal />
                          ფასნამატის შეცვლა
                        </Menu.Item>
                        <Menu.Item onClick={() => run(t, "toggle")}>
                          {published ? <EyeOff /> : <Eye />}
                          {published ? "მონახაზად შენახვა" : "გამოქვეყნება"}
                        </Menu.Item>
                        <Menu.Item onClick={() => run(t, "clone")}>
                          <CopyPlus />
                          ასლის შექმნა
                        </Menu.Item>
                        <Menu.Separator />
                        <Menu.Item onClick={() => onSocial(t)}>
                          <Share2 />
                          სოციალური ბარათი
                        </Menu.Item>
                        <Menu.Item onClick={() => run(t, "copy")}>
                          <Copy />
                          პოსტის კოპირება
                        </Menu.Item>
                        {t.novatourSessionId && t.source === "novatour" && (
                          <Menu.Item onClick={() => run(t, "sync")}>
                            <RefreshCw />
                            ფასის განახლება
                          </Menu.Item>
                        )}
                        <Menu.Separator />
                        <Menu.Item className="st-red" onClick={() => setDeleting(t)}>
                          <Trash2 />
                          წაშლა
                        </Menu.Item>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.Root>
              </div>
            </article>
          );
        })}
        {!results.length && (
          <Empty
            title={tours.length ? "ტური ვერ მოიძებნა" : "დაამატე პირველი ტური"}
            description={
              tours.length
                ? "სცადე სხვა სიტყვა ან შეცვალე ფილტრები."
                : "შექმენი ტური ან აირჩიე შეთავაზება Novatour-იდან."
            }
          >
            <button className="st-btn" onClick={tours.length ? reset : add}>
              {tours.length ? "ყველას ჩვენება" : "ტურის დამატება"}
            </button>
          </Empty>
        )}
      </div>
      <div className="st-list-footer">
        <span>
          {results.length > 0 && (
            <>
              საშუალო ფასნამატი ·{" "}
              {money(Math.round(results.reduce((sum, t) => sum + t.markupGel, 0) / results.length))}
            </>
          )}
        </span>
        <Pager
          count={results.length}
          current={current}
          onChange={(v) => {
            setPage(v);
            window.scrollTo(0, 0);
          }}
        />
      </div>
      {pricing && (
        <PriceDialog
          tour={pricing}
          close={() => setPricing(null)}
          save={async (markup) => {
            await onSave({ id: pricing.id, ...adjustedPrice(pricing, markup) });
            notify("ფასნამატი განახლდა");
          }}
        />
      )}
      {deleting && (
        <ConfirmDelete
          name={deleting.titleKa}
          close={() => setDeleting(null)}
          remove={async () => {
            await api("tours/" + encodeURIComponent(deleting.id), "DELETE");
            onRemove(deleting.id);
            notify("ტური წაიშალა");
          }}
        />
      )}
    </>
  );
}

function PriceDialog({
  tour,
  save,
  close,
}: {
  tour: Tour;
  save: (markup: number) => Promise<void>;
  close: () => void;
}) {
  const [amount, setAmount] = useState(tour.markupGel);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const next = adjustedPrice(tour, amount);
  const invalid =
    amount < 0 ||
    Object.values(next.groupPricing).some((n) => n < 0) ||
    next.monthlyPrices.some((m) => m.priceGel <= 0);
  return (
    <StudioDialog
      kind="sd-confirm"
      title="ფასნამატის შეცვლა"
      onClose={() => {
        if (!busy) close();
      }}
    >
      <form
        className="st-quick"
        onSubmit={async (e) => {
          e.preventDefault();
          if (invalid || busy) return;
          setBusy(true);
          try {
            await save(amount);
            close();
          } catch {
            setError(true);
          } finally {
            setBusy(false);
          }
        }}
      >
        <h3>{tour.titleKa}</h3>
        <p>
          თვითღირებულება · {priceBasis(tour)} მგზავრი · {money(tour.baseOperatorPriceGel)}
        </p>
        <label htmlFor="quick-price">ფასნამატი (₾)</label>
        <div className="st-actions">
          <button
            type="button"
            className="st-btn"
            aria-label="50 ლარით შემცირება"
            disabled={amount <= 0}
            onClick={() => setAmount(Math.max(0, amount - 50))}
          >
            <Minus size={16} />
          </button>
          <input
            id="quick-price"
            type="number"
            min={0}
            step={1}
            required
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
          />
          <button
            type="button"
            className="st-btn"
            aria-label="50 ლარით გაზრდა"
            onClick={() => setAmount(amount + 50)}
          >
            <Plus size={16} />
          </button>
        </div>
        <p>
          ფასი ერთ ადამიანზე · <strong>{money(next.pricePerPersonGel)}</strong>
        </p>
        <p className="st-sub">ჯგუფებისა და თვეების ფასებიც შეიცვლება.</p>
        {error && <p role="alert">შენახვა ვერ მოხერხდა. სცადე ხელახლა.</p>}
        {invalid && <p role="alert">გადაამოწმე ჯგუფის და თვის ფასები.</p>}
        <div className="sd-actions">
          <button type="button" className="st-btn" disabled={busy} onClick={close}>
            გაუქმება
          </button>
          <button className="st-btn primary" disabled={invalid || amount === tour.markupGel || busy}>
            {busy ? "ინახება…" : "შენახვა"}
          </button>
        </div>
      </form>
    </StudioDialog>
  );
}
