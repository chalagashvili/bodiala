import { Photo } from "@/components/ui/Photo";
import { useState } from "react";
import { ArrowRight, Shuffle } from "lucide-react";
import type { DailyPhoto } from "@/types/tour";
import { useClientPrefs } from "@/lib/clientStore";

export function DailyPhotoPolaroidWall({ photos }: { photos: DailyPhoto[] }) {
  const ka = useClientPrefs().lang === "ka";
  const [deck, setDeck] = useState(photos);
  const [flipped, setFlipped] = useState("");
  if (!deck.length) return null;
  return (
    <section id="daily-photo" className="section wrap">
      <div className="section-head">
        <h2 className="section-title">{ka ? "დღის ფოტო ბოდიალასგან" : "Postcards from Bodiala"}</h2>
        {deck.length > 1 && (
          <button
            className="inline-link"
            onClick={() => {
              setFlipped("");
              const next = deck.slice();
              for (let i = next.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [next[i], next[j]] = [next[j], next[i]];
              }
              if (next[0] === deck[0]) next.push(next.shift()!);
              setDeck(next);
            }}
          >
            <Shuffle size={18} />
            {ka ? "არევა" : "Shuffle"}
          </button>
        )}
      </div>
      <div className="postcards">
        {deck.map((p) => {
          const back = flipped === p.id;
          return (
            <article key={p.id}>
              <button aria-pressed={back} onClick={() => setFlipped(back ? "" : p.id)}>
                <span className="postcard-face">
                  <Photo sizes="(max-width: 860px) 360px, 320px" loading="lazy" src={p.imageUrl} alt="" />
                  <strong>{ka ? p.titleKa : p.titleEn}</strong>
                </span>
                <span className="postcard-back">{ka ? p.captionKa : p.captionEn}</span>
              </button>
              {back && (
                <a href={`/explore?q=${encodeURIComponent(p.linkedCountry)}`} className="inline-link">
                  {ka ? "ტურები" : "Tours"}
                  <ArrowRight size={17} />
                </a>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
