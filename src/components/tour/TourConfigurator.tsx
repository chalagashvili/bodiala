import { tourSizes } from "@/lib/photos";
import { Photo } from "@/components/ui/Photo";
import { Dropdown } from "@/components/ui/Dropdown";
import { useState, type SyntheticEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Heart,
  MessageCircle,
  Printer,
  Share2,
} from "lucide-react";
import type { PublicTour as Tour, TourSummary, TravelerMode } from "@/types/tour";
import { formatMoney, toggleSavedId, useClientPrefs } from "@/lib/clientStore";
import { groupNames, origin, duration, meals, cover } from "@/lib/i18n";
import { quote } from "@/lib/pricing";
import {
  calculateMonthlyInstallment,
  GEORGIAN_BANKS,
  getGeorgiaTravelInfo,
  INSTALLMENT_TERMS,
} from "@/lib/georgiaTravelInfo";
import { PublicPage, type PageProps } from "@/components/layout/PublicPage";
import { Modal } from "@/components/layout/Modal";

type Props = PageProps<TourSummary> & {
  tour: Tour;
  relatedTours: TourSummary[];
  initialMode: TravelerMode;
  initialTier: string;
  initialMonth: string;
};
export function TourPage(props: Props) {
  return (
    <PublicPage {...props}>
      <TourConfigurator {...props} />
    </PublicPage>
  );
}
function TourConfigurator({
  tour: t,
  settings,
  relatedTours,
  initialMode,
  initialTier,
  initialMonth,
}: Props) {
  const { lang, currency, savedIds } = useClientPrefs();
  const ka = lang === "ka";
  const saved = savedIds.includes(t.id);
  const [photo, setPhoto] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [copy, setCopy] = useState("");
  const [mode, setMode] = useState(initialMode);
  const [tier, setTier] = useState(
    Math.max(
      0,
      t.hotelTiers.findIndex((x) => x.id === initialTier),
    ),
  );
  const [month, setMonth] = useState(
    Math.max(
      0,
      t.monthlyPrices.findIndex((x) => x.month === initialMonth),
    ),
  );
  const [bank, setBank] = useState<string>(GEORGIAN_BANKS[0].id);
  const [term, setTerm] = useState(12);
  const [finance, setFinance] = useState(false);
  const [status, setStatus] = useState<"pending" | "sent" | "error" | null>(null);
  const money = (p: number) => formatMoney(p, currency, settings);
  const name = ka ? t.titleKa : t.titleEn;
  const hotel = t.hotelTiers[tier];
  const date = t.monthlyPrices[month];
  const { total, perPerson } = quote(t, mode, tier, month);
  const info = getGeorgiaTravelInfo(t.countryEn, t.departureAirports);
  const flight = t.flightInfo;
  const kg = ka ? "კგ" : "kg";
  const details = [
    name,
    groupNames[lang][mode],
    ka ? date?.labelKa : date?.labelEn,
    ka ? hotel?.labelKa : hotel?.labelEn,
    `${ka ? "ჯამში" : "Total"} ${money(total)}`,
    finance ? `${bank} · ${term} ${ka ? "თვე" : "months"}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const wa = `https://wa.me/${settings.whatsappPhone.replace(/\D/g, "")}?text=${encodeURIComponent((ka ? "გამარჯობა, მარიამ! მაინტერესებს ტური " : "Hi Mariami, I’m interested in ") + details)}`;
  async function share() {
    const url = new URL(location.href);
    url.search = new URLSearchParams({ mode, tier: hotel?.id || "", month: date?.month || "" }).toString();
    try {
      await navigator.clipboard.writeText(details + "\n" + url);
      setCopy(ka ? "დაკოპირდა" : "Copied");
    } catch {
      setCopy(ka ? "ვერ დაკოპირდა" : "Copy failed");
    }
    window.setTimeout(() => setCopy(""), 2200);
  }
  async function book(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("pending");
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          tourId: t.id,
          tourTitle: name,
          travelerMode: mode,
          preferredMonth: date?.labelKa || date?.month || "",
          hotelTier: hotel?.name || "",
          estimatedTotalGel: total,
          installmentBank: finance ? bank : undefined,
          installmentMonths: finance ? term : undefined,
          source: "booking",
        }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }
  const stay = t.multiCityStops;
  const include = ka ? t.inclusionsKa : t.inclusionsEn,
    exclude = ka ? t.exclusionsKa : t.exclusionsEn;
  return (
    <div className="wrap detail">
      <div className="detail-actions print:hidden">
        <a className="inline-link" href="/explore">
          <ArrowLeft size={18} />
          {ka ? "ყველა ტური" : "All tours"}
        </a>
        <button
          className="icon-btn"
          onClick={() => toggleSavedId(t.id)}
          aria-pressed={saved}
          aria-label={ka ? "ტურის შენახვა" : "Save tour"}
        >
          <Heart size={20} fill={saved ? "currentColor" : "none"} />
        </button>
        <button className="quiet" onClick={share}>
          <Share2 size={18} />
          {copy || (ka ? "გაზიარება" : "Share")}
        </button>
        <button className="icon-btn" onClick={() => window.print()} aria-label={ka ? "ბეჭდვა" : "Print"}>
          <Printer size={19} />
        </button>
      </div>
      <h1 className="section-title">{name}</h1>
      <div className="detail-meta">
        <span>
          {origin(t, lang)} · {duration(t, lang)}
        </span>
        {t.bookingUrl && (
          <a href={t.bookingUrl} rel="noreferrer" target="_blank">
            Booking.com{" "}
            {t.bookingRating > 0 && `${t.bookingRating}/10 (${t.bookingReviewCount.toLocaleString("en-US")})`}
            <ExternalLink size={15} />
          </a>
        )}
      </div>
      <div className="tour-layout">
        <div className="tour-story">
          <button className="main-photo" onClick={() => setLightbox(true)}>
            <Photo
              sizes={tourSizes}
              loading="eager"
              alt={name}
              src={t.images[photo] || cover(t)}
              fetchPriority="high"
            />
          </button>
          {t.images.length > 1 && (
            <div className="thumbnails">
              {t.images.map((src, i) => (
                <button
                  key={i}
                  aria-pressed={photo === i}
                  onClick={() => setPhoto(i)}
                  aria-label={`${ka ? "ფოტო" : "Photo"} ${i + 1}`}
                >
                  <Photo sizes="80px" loading="lazy" alt="" src={src} />
                </button>
              ))}
            </div>
          )}
          <p className="story-intro">{ka ? t.subtitleKa : t.subtitleEn}</p>
          <p>{ka ? t.descriptionKa : t.descriptionEn}</p>
          <section>
            <h2>{ka ? "ფრენა და ბარგი" : "Flights and luggage"}</h2>
            <dl>
              {[
                [ka ? "მარშრუტი" : "Route", flight.outboundRoute],
                [
                  flight.airline,
                  flight.direct
                    ? ka
                      ? "პირდაპირი ფრენა"
                      : "Direct"
                    : ka
                      ? "გადაჯდომით"
                      : "With a connection",
                ],
                [ka ? "გამგზავრება" : "Outbound", flight.outboundTime],
                [ka ? "დაბრუნება" : "Return", flight.returnTime],
                [ka ? "ჩასაბარებელი ბარგი" : "Checked baggage", `${flight.checkedKg} ${kg}`],
                [ka ? "ხელბარგი" : "Cabin bag", `${flight.carryOnKg} ${kg}`],
                ...(flight.handbagKg ? [[ka ? "პირადი ჩანთა" : "Handbag", `${flight.handbagKg} ${kg}`]] : []),
                [ka ? "კვება" : "Meals", meals[lang][hotel?.mealPlan || t.mealPlan]],
              ].map(([k, v], i) => (
                <div key={i}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          {!!stay.length && (
            <section>
              <h2>{ka ? "მარშრუტი და სასტუმროები" : "Itinerary and hotels"}</h2>
              <ol className="itinerary">
                {stay.map((s, i) => (
                  <li key={i}>
                    <strong>
                      {ka ? s.cityKa : s.cityEn} · {s.nights} {ka ? "ღამე" : "nights"}
                    </strong>
                    {s.bookingUrl ? (
                      <a href={s.bookingUrl} rel="noreferrer" target="_blank">
                        {s.hotelName}
                        <ExternalLink size={14} />
                      </a>
                    ) : (
                      <p>{s.hotelName}</p>
                    )}
                    {s.transportToNext && (
                      <small>
                        {ka
                          ? s.transportToNext
                              .replace(
                                /High-Speed Train|High-Speed|Regional Rail|Intercity Train|Train|Rail/g,
                                "მატარებელი",
                              )
                              .replace(/(\d+)h/g, "$1 სთ")
                              .replace(/(\d+)m/g, "$1 წთ")
                          : s.transportToNext}
                      </small>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}
          {!!include.length && (
            <section>
              <h2>{ka ? "ფასში შედის" : "What’s included"}</h2>
              <ul>
                {include.map((inc, i) => (
                  <li key={i}>
                    <Check size={18} />
                    {inc}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!!exclude.length && (
            <section>
              <h2>{ka ? "დამატებითი ხარჯები" : "Additional expenses"}</h2>
              <ul>
                {exclude.map((exc, i) => (
                  <li key={i}>{exc}</li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2>{ka ? "გამგზავრებამდე" : "Before departure"}</h2>
            <p>
              {ka ? info.visaBadgeKa : info.visaBadgeEn} · {ka ? info.docHintKa : info.docHintEn}
            </p>
            <p>
              {ka ? info.climateKa : info.climateEn} · {ka ? info.flightDurationKa : info.flightDurationEn}
            </p>
            <p>
              {ka
                ? "დაჯავშნამდე გადაამოწმე ქვეყანაში შესვლის მოქმედი პირობები."
                : "Check current entry requirements before booking."}
            </p>
          </section>
        </div>
        <aside className="booking stack">
          <div className="quote" aria-live="polite">
            <strong>{money(perPerson)}</strong> {ka ? "ერთ ადამიანზე" : "per person"}
            <p>
              {ka ? "ჯამში" : "Total"} · <b>{money(total)}</b>
            </p>
            {t.seatsLeft !== null && (
              <small>{ka ? `დარჩენილია ${t.seatsLeft} ადგილი` : `${t.seatsLeft} seats left`}</small>
            )}
          </div>
          <fieldset>
            <legend>{ka ? "მგზავრები" : "Travelers"}</legend>
            <div className="choices">
              {(Object.keys(groupNames[lang]) as TravelerMode[])
                .filter((m) => m !== "family2plus2" || !t.flags.isAdultsOnly)
                .map((m) => (
                  <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
                    {groupNames[lang][m]}
                  </button>
                ))}
            </div>
          </fieldset>
          {!!hotel && (
            <Dropdown
              label={ka ? "განთავსება" : "Accommodation"}
              value={tier}
              onChange={setTier}
              items={t.hotelTiers.map((h, value) => ({
                value,
                label:
                  (ka ? h.labelKa : h.labelEn) + (h.priceDeltaGel ? ` (+${money(h.priceDeltaGel)})` : ""),
              }))}
            />
          )}
          {!!date && (
            <fieldset>
              <legend>{ka ? "გამგზავრება" : "Departure"}</legend>
              <div className="choices">
                {t.monthlyPrices.map((m, i) => (
                  <button key={i} aria-pressed={month === i} onClick={() => setMonth(i)}>
                    {ka ? m.labelKa : m.labelEn}
                    <small>{money(quote(t, mode, tier, i).perPerson)}</small>
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="finance">
            <label>
              <input type="checkbox" checked={finance} onChange={(e) => setFinance(e.target.checked)} />
              {ka ? "განვადების გამოთვლა" : "Estimate installments"}
            </label>
            {finance && (
              <div className="stack">
                <Dropdown
                  label={ka ? "ბანკი" : "Bank"}
                  value={bank}
                  onChange={setBank}
                  items={GEORGIAN_BANKS.map((b) => ({ value: b.id, label: ka ? b.labelKa : b.labelEn }))}
                />
                <div className="choices">
                  {INSTALLMENT_TERMS.map((n) => (
                    <button key={n} aria-pressed={n === term} onClick={() => setTerm(n)}>
                      {n} {ka ? "თვე" : "mo"}
                    </button>
                  ))}
                </div>
                <p>
                  ≈ {money(calculateMonthlyInstallment(total, term))}{" "}
                  {ka ? "თვეში, პროცენტისა და საკომისიოს გარეშე" : "per month before interest and fees"}
                </p>
              </div>
            )}
          </div>
          {status === "sent" ? (
            <p role="status">
              {ka
                ? "მოთხოვნა გაიგზავნა. მარიამი გადაამოწმებს ფასსა და თავისუფალ ადგილებს და დაგიკავშირდება."
                : "Request received. Mariami will check the price and availability and contact you."}
            </p>
          ) : (
            <form className="stack print:hidden" onSubmit={book}>
              <label>
                {ka ? "სახელი და გვარი" : "Full name"}
                <input required name="customerName" autoComplete="name" maxLength={120} />
              </label>
              <label>
                {ka ? "ტელეფონი" : "Phone"}
                <input
                  required
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  minLength={4}
                  maxLength={60}
                  placeholder="+995 5XX XX XX XX"
                />
              </label>
              <label>
                {ka ? "კომენტარი (არასავალდებულო)" : "Comments (optional)"}
                <input name="notes" maxLength={1000} />
              </label>
              {status === "error" && (
                <p role="alert">
                  {ka ? "გაგზავნა ვერ მოხერხდა. სცადე ხელახლა." : "Couldn’t send your request. Please retry."}
                </p>
              )}
              <button className="action" disabled={status === "pending"}>
                {status === "pending"
                  ? ka
                    ? "იგზავნება…"
                    : "Sending…"
                  : ka
                    ? "ჯავშნის მოთხოვნა"
                    : "Request a booking"}
              </button>
            </form>
          )}
          <a className="quiet print:hidden" href={wa}>
            <MessageCircle size={18} />
            {ka ? "მიწერე მარიამს WhatsApp-ზე" : "Chat with Mariami on WhatsApp"}
          </a>
        </aside>
      </div>
      {!!relatedTours.length && (
        <section className="section print:hidden">
          <div className="section-head">
            <h2 className="section-title">{ka ? "მსგავსი ტურები" : "Similar tours"}</h2>
            <a className="inline-link" href="/explore">
              {ka ? "ყველა ტური" : "All tours"}
              <ArrowRight size={18} />
            </a>
          </div>
          <div className="related">
            {relatedTours.map((r) => (
              <a href={`/tours/${r.slug}`} key={r.id}>
                <Photo
                  sizes="(max-width: 700px) 92vw, min(28vw,450px)"
                  loading="lazy"
                  src={cover(r)}
                  alt=""
                />
                <h3>{ka ? r.titleKa : r.titleEn}</h3>
                {money(quote(r, "friends4").perPerson)}
              </a>
            ))}
          </div>
        </section>
      )}
      {lightbox && (
        <Modal title={name} className="portal-modal" close={() => setLightbox(false)}>
          <Photo
            sizes="min(92vw, 900px)"
            loading="eager"
            className="lightbox"
            src={t.images[photo] || cover(t)}
            alt={name}
          />
        </Modal>
      )}
    </div>
  );
}
