import { Photo } from "@/components/ui/Photo";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Heart, Plane } from "lucide-react";
import { useClientPrefs, toggleSavedId, formatMoney } from "@/lib/clientStore";
import { duration, cover, origin } from "@/lib/i18n";
import { quote } from "@/lib/pricing";
import type { PublicSettings as AgencySettings, PublicTour as Tour } from "@/types/tour";

const cap = (n: number) => Math.max(0, Math.min(n, 1));
const countLabel = (n: number) => String(n).padStart(2, "0");
const flatQuery = "(prefers-reduced-motion: reduce), (max-height: 570px)";

// Each flight starts and finishes with a short stationary interval to read the card.
// Reversing scroll retraces the same path, including the bank past the camera.
function pose(distance: number) {
  const behind = Math.max(0, distance);
  const past = cap(-distance);
  const x = behind * 36 - past * past * 47;
  const y = behind * -3 - past * 7;
  const depth = -behind * 205 + past * 820;
  const bank = -4 + behind * 8 - past * 14;
  const turn = -10 + behind * 6 + past * 28;
  const opacity = cap(1 - Math.max(0, behind - 2) * 1.1) * cap((0.85 - past) / 0.32);
  return {
    transform: `translate3d(${x}%,${y}%,${depth}px) rotateY(${turn}deg) rotateZ(${bank}deg)`,
    opacity,
  };
}

export function KineticPortalTunnel({ tours, settings }: { tours: Tour[]; settings: AgencySettings }) {
  const { lang, currency, savedIds } = useClientPrefs();
  const ka = lang === "ka";
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const featured = tours.filter((t) => t.featuredInPortal);
  const items = (featured.length ? featured : tours).slice(0, 5);
  const [index, setIndex] = useState(0);
  const [flat, setFlat] = useState(false);
  const count = items.length;
  const active = items[index] || items[0];

  useEffect(() => {
    if (!section.current || !stage.current || !stack.current) return;
    const track = section.current;
    const viewport = stage.current;
    const cards = Array.from(stack.current.children) as HTMLElement[];
    const media = matchMedia(flatQuery);
    let raf = 0,
      lastIndex = -1;
    function render() {
      raf = 0;
      if (media.matches) return;
      const range = track.offsetHeight - viewport.offsetHeight;
      const top = track.getBoundingClientRect().top;
      const raw = range > 0 ? cap(-top / range) * (count - 1) : 0;
      const approach = cap(top / viewport.offsetHeight);
      const segment = Math.floor(raw);
      const phase = cap((raw - segment - 0.1) / 0.8);
      const position = segment + phase * phase * (3 - 2 * phase);
      const next = Math.min(count - 1, Math.floor(position + 0.34));
      if (lastIndex !== next) {
        setIndex(next);
        lastIndex = next;
      }
      for (const [i, card] of cards.entries()) {
        const { transform, opacity } = pose(i - position + 0.68 * approach * approach);
        card.style.transform = transform;
        card.style.opacity = String(opacity);
        const image = card.querySelector("img");
        if (image) image.style.transform = `scale(${1.01 + 0.22 * cap(position - i)})`;
      }
      if (progress.current) progress.current.style.transform = `scaleX(${(position + 1) / count})`;
    }
    function update() {
      if (!raf && !media.matches) raf = requestAnimationFrame(render);
    }
    function mode() {
      setFlat(media.matches);
      if (media.matches) {
        for (const card of cards) {
          card.style.removeProperty("transform");
          card.style.removeProperty("opacity");
          card.querySelector("img")?.style.removeProperty("transform");
        }
        lastIndex = -1;
      } else update();
    }
    mode();
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener("scroll", update, { passive: true });
        update();
      } else window.removeEventListener("scroll", update);
    });
    observer.observe(track);
    media.addEventListener("change", mode);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      media.removeEventListener("change", mode);
      cancelAnimationFrame(raf);
    };
  }, [count]);

  if (!active) return null;
  function jump(to: number) {
    if (flat || count <= 1) {
      setIndex(to);
      return;
    }
    const track = section.current!,
      height = stage.current!.offsetHeight;
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((track.offsetHeight - height) * to) / (count - 1), behavior: "smooth" });
  }
  const saved = savedIds.includes(active.id);
  const route =
    active.flightInfo.outboundRoute.split(" / ").find((segment) => segment.includes("→")) ??
    active.flightInfo.outboundRoute;
  const href = `/tours/${active.slug}`;
  return (
    <section ref={section} id="portal" className="tunnel" style={{ "--steps": count - 1 } as CSSProperties}>
      <div className="tunnel-stage" ref={stage}>
        <div className="wrap stage-layout">
          <div className="tour-intro">
            <div className="scene-tally">
              <strong>{countLabel(index + 1)}</strong>
              <div>
                <div ref={progress} style={{ transform: `scaleX(${(index + 1) / count})` }} />
              </div>
              {countLabel(count)}
              <span>{ka ? "რჩეული ტურები" : "Featured tours"}</span>
            </div>
            {/* Share one grid cell to reserve space for the longest Georgian title. */}
            <div className="scene-copy" aria-live="polite" aria-atomic="true">
              {items.map((item, i) => (
                <div key={item.id} className="scene-description" aria-hidden={index !== i}>
                  <h2>{ka ? item.titleKa : item.titleEn}</h2>
                  <p>{ka ? item.subtitleKa : item.subtitleEn}</p>
                  <div className="flight-summary">
                    {origin(item, lang)} · {duration(item, lang)}
                  </div>
                  <div className="scene-price">
                    {formatMoney(quote(item, "friends4").perPerson, currency, settings)}{" "}
                    <small>{ka ? "ერთ ადამიანზე" : "per person"}</small>
                  </div>
                </div>
              ))}
            </div>
            <div className="scene-actions">
              <a className="action secondary" href={href}>
                {ka ? "ტურის ნახვა" : "View tour"}
                <ArrowRight size={18} />
              </a>
              <button
                className="icon-btn"
                aria-pressed={saved}
                aria-label={ka ? "ტურის შენახვა" : "Save tour"}
                onClick={() => toggleSavedId(active.id)}
              >
                <Heart size={19} fill={saved ? "currentColor" : "none"} />
              </button>
              <a href="/explore" className="inline-link">
                {ka ? "ყველა ტური" : "All tours"}
              </a>
            </div>
          </div>
          <div className="portal-scene">
            <div className="portal-orbit" aria-hidden="true" />
            <div ref={stack} className="portal-stack">
              {items.map((t, i) => (
                <a
                  key={t.id}
                  href={`/tours/${t.slug}`}
                  className="depth-card"
                  data-active={i === index}
                  tabIndex={i === index ? 0 : -1}
                  aria-hidden={i !== index}
                  aria-label={ka ? t.titleKa : t.titleEn}
                  style={{ zIndex: count - i, ...(!flat ? pose(i) : {}) }}
                >
                  <div className="print-crop">
                    {i <= index + 2 && (
                      <Photo
                        sizes="(max-width: 760px) min(61vw, 420px), (max-width: 960px) and (orientation: portrait) 54vw, min(36vw, 54svh, 535px)"
                        src={cover(t)}
                        alt=""
                        fetchPriority="low"
                      />
                    )}
                  </div>
                  <span>{ka ? t.destinationCityKa : t.destinationCityEn}</span>
                </a>
              ))}
            </div>
            <div className="flight-tag">
              <Plane size={20} />
              {route}
            </div>
          </div>
          <div className="tunnel-controls">
            <button
              className="icon-btn"
              aria-label={ka ? "წინა ტური" : "Previous tour"}
              disabled={!index}
              onClick={() => jump(index - 1)}
            >
              <ArrowLeft size={20} />
            </button>
            {items.map((t, i) => (
              <button
                key={t.id}
                aria-label={ka ? t.titleKa : t.titleEn}
                aria-pressed={i === index}
                onClick={() => jump(i)}
              >
                <i />
              </button>
            ))}
            <button
              className="icon-btn"
              aria-label={ka ? "შემდეგი ტური" : "Next tour"}
              disabled={index === count - 1}
              onClick={() => jump(index + 1)}
            >
              <ArrowRight size={20} />
            </button>
          </div>
          <a href="#routes" className="skip-portal">
            {ka ? "რუკაზე გადასვლა" : "Skip to map"}
            <ArrowDown size={17} />
          </a>
        </div>
      </div>
    </section>
  );
}
