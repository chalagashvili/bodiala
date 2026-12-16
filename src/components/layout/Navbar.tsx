import { Photo } from "@/components/ui/Photo";
import { quote } from "@/lib/pricing";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  Heart,
  Menu,
  Phone,
  MessageCircleMore,
  Trash2,
  MessageCircle,
  Globe2,
} from "lucide-react";
import { BodialaLogo } from "@/components/brand/BodialaLogo";
import {
  clearSavedIds,
  formatMoney,
  setCurrency,
  setLang,
  setPreferredAirport,
  toggleSavedId,
  useClientPrefs,
} from "@/lib/clientStore";
import { airports, cover } from "@/lib/i18n";
import type { PublicSettings as AgencySettings, TourSummary as Tour } from "@/types/tour";
import { Modal } from "./Modal";

export function Navbar({
  home,
  tours,
  settings,
}: {
  home: boolean;
  tours: Tour[];
  settings: AgencySettings;
}) {
  const { lang, currency, savedIds, preferredAirport } = useClientPrefs();
  const ka = lang === "ka";
  const [panel, setPanel] = useState<"menu" | "saved" | "prefs" | null>(null);
  const saved = tours.filter((t) => savedIds.includes(t.id));
  const number = settings.whatsappPhone;
  const message = [
    ka ? "გამარჯობა, მარიამ! მაინტერესებს ეს ტურები" : "Hi Mariami, I’m interested in these tours",
    ...saved.map((t) => (ka ? t.titleKa : t.titleEn)),
  ].join("\n");
  const [current, setCurrent] = useState("portal");
  useEffect(() => {
    if (!home) return;
    const sections = ["portal", "routes", "multicity", "daily-photo"].map((id) =>
      document.getElementById(id),
    );
    let pending = 0;
    function update() {
      pending = 0;
      const active = sections
        .filter((section) => section && section.getBoundingClientRect().top <= innerHeight * 0.35)
        .at(-1);
      setCurrent(active?.id || "portal");
    }
    function schedule() {
      if (!pending) pending = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(pending);
    };
  }, [home]);
  const links = [
    [
      home ? "/#portal" : "/explore",
      home ? (ka ? "რჩეული ტურები" : "Featured") : ka ? "ყველა ტური" : "All tours",
    ],
    ["/#routes", ka ? "მიმართულებები" : "Destinations"],
    ["/#multicity", ka ? "ევროპის ტურები" : "Europe by rail"],
    [
      home ? "/#daily-photo" : "/#contact",
      home ? (ka ? "დღის ფოტო" : "Postcards") : ka ? "კონტაქტი" : "Contact",
    ],
  ];
  const nav = (
    <nav>
      {links.map(([url, label]) => (
        <a
          href={url}
          key={url}
          aria-current={home && url === "/#" + current ? "location" : undefined}
          onClick={() => setPanel(null)}
        >
          {label}
        </a>
      ))}
    </nav>
  );
  const call = (
    <a className="nav-phone" href={`tel:${number}`}>
      <Phone size={17} />
      {number.replace(/(\+995)(\d{3})(\d{3})(\d{3})/, "$1 $2 $3 $4")}
    </a>
  );
  const labels = {
    menu: ka ? "მენიუ" : "Menu",
    saved: ka ? "შენახული ტურები" : "Saved tours",
    prefs: ka ? "პარამეტრები" : "Preferences",
  };
  return (
    <>
      <header className={`topbar print:hidden ${home ? "over-photo" : ""}`}>
        <div className="wrap">
          <a href="/">
            <BodialaLogo variant="dark" />
          </a>
          {nav}
          <div className="nav-actions">
            {!home && call}
            <button className="icon-btn relative" onClick={() => setPanel("saved")} aria-label={labels.saved}>
              <Heart size={21} fill={saved.length ? "currentColor" : "none"} />
              {!!saved.length && <sup>{saved.length}</sup>}
            </button>
            <button className="locale" onClick={() => setPanel("prefs")} aria-label={labels.prefs}>
              <Globe2 size={18} />
              {ka ? "ქარ" : "EN"}
              <ChevronDown size={15} />
            </button>
            <button
              className="icon-btn nav-chat"
              aria-label={ka ? "ტურის შერჩევა ან შეტყობინების გაგზავნა" : "Find a trip or message the agency"}
              onClick={() => window.dispatchEvent(new Event("bodiala:open-concierge"))}
            >
              <MessageCircleMore size={21} />
            </button>
            {home && (
              <a className="action nav-explore" href="/explore">
                {ka ? "ყველა ტური" : "All tours"} <span>({tours.length})</span>
              </a>
            )}
            <button className="icon-btn nav-toggle" onClick={() => setPanel("menu")} aria-label={labels.menu}>
              <Menu />
            </button>
          </div>
        </div>
      </header>
      {panel && (
        <Modal title={labels[panel]} close={() => setPanel(null)}>
          {panel === "menu" && (
            <div className="mobile-nav">
              {nav}
              <button
                type="button"
                className="inline-link"
                onClick={() => {
                  setPanel(null);
                  window.dispatchEvent(new Event("bodiala:open-chat"));
                }}
              >
                <MessageCircle size={18} />
                {ka ? "მოგვწერე" : "Message us"}
              </button>
              {call}
              <a href={home ? "/explore" : "/#daily-photo"} onClick={() => setPanel(null)}>
                {home ? (ka ? "ყველა ტური" : "All tours") : ka ? "დღის ფოტო" : "Daily photo"}
              </a>
              <button
                onClick={() => {
                  setPanel(null);
                  window.dispatchEvent(new Event("bodiala:open-concierge"));
                }}
              >
                {ka ? "ტურის შერჩევა" : "Trip finder"}
              </button>
            </div>
          )}
          {panel === "prefs" && (
            <div className="stack">
              <fieldset>
                <legend>{ka ? "ენა" : "Language"}</legend>
                <div className="choices">
                  <button lang="ka" aria-pressed={ka} onClick={() => setLang("ka")}>
                    ქართული
                  </button>
                  <button lang="en" aria-pressed={!ka} onClick={() => setLang("en")}>
                    English
                  </button>
                </div>
              </fieldset>
              <fieldset>
                <legend>{ka ? "ვალუტა" : "Currency"}</legend>
                <div className="choices">
                  {(["GEL", "EUR", "USD"] as const).map((c) => (
                    <button key={c} aria-pressed={currency === c} onClick={() => setCurrency(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>{ka ? "გამგზავრების ქალაქი" : "Departure city"}</legend>
                <div className="choices">
                  {(["ALL", "KUT", "TBS"] as const).map((ap) => (
                    <button
                      key={ap}
                      aria-pressed={preferredAirport === ap}
                      onClick={() => setPreferredAirport(ap)}
                    >
                      {airports[lang][ap]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <button className="action" onClick={() => setPanel(null)}>
                {ka ? "მზადაა" : "Done"}
              </button>
            </div>
          )}
          {panel === "saved" && (
            <div className="stack">
              {saved.length === 0 ? (
                <>
                  <p>
                    {ka
                      ? "მოგეწონა ტური? გულის ნიშნით აქ შეინახავ."
                      : "Tap the heart on a tour to save it here."}
                  </p>
                  <a className="action" href="/explore">
                    {ka ? "ტურების ნახვა" : "Browse tours"}
                  </a>
                </>
              ) : (
                <>
                  {saved.map((t) => (
                    <div key={t.id} className="saved-row">
                      <a href={`/tours/${t.slug}`}>
                        <Photo sizes="80px" src={cover(t)} alt="" width="76" height="64" />
                        <span>
                          {ka ? t.titleKa : t.titleEn}
                          <small>{formatMoney(quote(t, "friends4").perPerson, currency, settings)}</small>
                        </span>
                      </a>
                      <button
                        className="icon-btn"
                        aria-label={ka ? "სიიდან წაშლა" : "Remove from saved"}
                        onClick={() => toggleSavedId(t.id)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                  <a
                    className="action"
                    href={`https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`}
                  >
                    <MessageCircle size={19} />
                    {ka ? "გაუგზავნე მარიამს" : "Send to Mariami"}
                  </a>
                  <button className="quiet" onClick={clearSavedIds}>
                    {ka ? "სიის გასუფთავება" : "Clear list"}
                  </button>
                </>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
