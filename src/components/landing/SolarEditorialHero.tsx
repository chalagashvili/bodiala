import { archPhoto, archSizes } from "@/lib/photos";
import { Photo } from "@/components/ui/Photo";
import { useRef, type PointerEvent } from "react";
import { ArrowRight, Compass, Plane, Search, Send } from "lucide-react";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";
import { cover } from "@/lib/i18n";
import { quote } from "@/lib/pricing";
import type { PublicSettings as AgencySettings, PublicTour as Tour } from "@/types/tour";

function PassportSeal() {
  return (
    <svg className="seal" viewBox="0 0 96 96" aria-hidden="true">
      <defs>
        <path id="stamp-type" d="M 15,48 a 33,33 0 1 1 66,0 a 33,33 0 1 1 -66,0" />
      </defs>
      <circle
        cx="48"
        cy="48"
        r="44"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeDasharray="1 4.13"
        strokeLinecap="round"
      />
      <circle cx="48" cy="48" r="45" fill="currentColor" />
      <g fill="none" stroke="#fff2db" strokeWidth="1">
        <circle cx="48" cy="48" r="41" />
        <circle cx="48" cy="48" r="26" />
      </g>
      <text fontSize="9.4" fontWeight="750" fill="#fff2db" letterSpacing="1.7">
        <textPath href="#stamp-type" startOffset="1%" textLength="201">
          BODIALA TRAVEL • TBILISI • GEORGIA •
        </textPath>
      </text>
      <g transform="translate(31 31)" color="#fff2db">
        <Plane size={34} fill="currentColor" strokeWidth={1} />
      </g>
    </svg>
  );
}
export function SolarEditorialHero({ tours, settings }: { tours: Tour[]; settings: AgencySettings }) {
  const { lang, currency } = useClientPrefs();
  const ka = lang === "ka";
  const arch = useRef<HTMLDivElement>(null);
  const tilt = (e?: PointerEvent<HTMLElement>) => {
    if (
      !arch.current ||
      (e && (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches))
    )
      return;
    const x = e ? (e.clientX / window.innerWidth - 0.5) * 2 : 0;
    const y = e ? (e.clientY / window.innerHeight - 0.45) * 2 : 0;
    arch.current.style.transform = `rotateY(${x * 6}deg) rotateX(${-y * 5}deg)`;
  };
  const venice = tours.find((t) => t.id === "tour-venice-carnival");
  const previews = ["tour-italy-4-cities", "tour-paris-disneyland", "tour-vienna-express"]
    .map((id) => tours.find((t) => t.id === id))
    .filter((t): t is Tour => !!t);
  const shortTitle = (t: Tour) => {
    const title = ka ? t.titleKa : t.titleEn;
    return title === "Paris + Disneyland® Park Fairytale" ? "Paris & Disneyland" : title.split(" · ")[0];
  };
  const words = ka ? ["იბოდიალე", "თავისუფლად", "მზიან", "სამყაროში"] : ["ROAM", "THE", "SUNLIT", "WORLD"];
  return (
    <section className="solar" onPointerMove={tilt} onPointerLeave={() => tilt()}>
      <p className="motto">{ka ? settings.sloganKa : settings.sloganEn}</p>
      <div className="solar-composition">
        <h1 aria-label={words.join(" ")}>
          {words.map((word, i) => (
            <span key={i} aria-hidden="true">
              {word}
            </span>
          ))}
        </h1>
        <div className="arch">
          <div ref={arch} className="parallax">
            <a href={ka ? "/explore?q=იტალია" : "/explore?q=Italy"} className="arch-print">
              <Photo
                sizes={archSizes}
                loading="eager"
                src={archPhoto}
                alt={ka ? "პოზიტანო, იტალია" : "Positano, Italy"}
                fetchPriority="high"
                width="864"
                height="1152"
              />
              <span>{ka ? "ამალფი · იტალია" : "Amalfi Coast · Italy"}</span>
            </a>
            {venice && (
              <a className="boarding" href={`/tours/${venice.slug}`}>
                <span>
                  <Plane size={15} />
                  {ka ? "ვენეცია" : "Venice"}
                </span>
                <strong>
                  KUT <ArrowRight size={14} /> VCE
                </strong>
                <span>
                  {formatMoney(quote(venice, "friends4").perPerson, currency, settings)}
                  <i />
                </span>
              </a>
            )}
            <PassportSeal />
            <a className="charm" href="#routes">
              <Compass size={32} />
              <span>
                <strong>TBS &amp; KUT</strong>
                <small>{ka ? "მარშრუტები" : "Flight map"}</small>
              </span>
            </a>
          </div>
        </div>
      </div>
      <form className="search-box" role="search" action="/explore">
        <Search size={22} />
        <input
          aria-label={ka ? "ტურის ძიება" : "Search tours"}
          type="search"
          name="q"
          maxLength={400}
          placeholder={
            ka
              ? "მაგალითად, იტალია აპრილში 1 500 ₾-მდე"
              : "Describe a trip, like Italy in April under 1,500 ₾"
          }
        />
        <button className="action">
          {ka ? "მოძებნე" : "Search"}
          <Send size={17} />
        </button>
      </form>
      <div className="mini-routes wrap">
        {[...previews, ...tours.filter((t) => !previews.includes(t))].slice(0, 3).map((t) => (
          <a key={t.id} href={`/tours/${t.slug}`}>
            <Photo
              sizes="(min-width:761px) and (max-width:960px) 28vw, 80px"
              loading="eager"
              src={cover(t)}
              alt=""
              width="80"
              height="80"
            />
            <div>
              <div className="mini-top">
                <span>
                  {t.departureAirports.join(" / ")} · {t.days} {ka ? "დღე" : "days"}
                </span>
                <b>{formatMoney(quote(t, "friends4").perPerson, currency, settings)}</b>
              </div>
              <h2>{shortTitle(t)}</h2>
              <p>
                {ka ? t.countryKa : t.countryEn} · {t.nights} {ka ? "ღამე" : "nights"}
              </p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
