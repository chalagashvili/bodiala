import { useState } from "react";
import { ArrowRight, Camera, RotateCw } from "lucide-react";
import type { DailyPhoto } from "@/types/tour";
import { useClientPrefs } from "@/lib/clientStore";
import { t } from "@/lib/i18n";

interface DailyPhotoPolaroidWallProps {
  photos: DailyPhoto[];
}

export function DailyPhotoPolaroidWall({ photos }: DailyPhotoPolaroidWallProps) {
  const prefs = useClientPrefs();
  const copy = t(prefs.lang);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [activeDeckOrder, setActiveDeckOrder] = useState<DailyPhoto[]>(photos);

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const shuffleCards = () => {
    setActiveDeckOrder((prev) => {
      if (prev.length <= 1) return prev;
      return [...prev.slice(1), prev[0]];
    });
  };

  const tilts = [-4, 3, -2.5, 4.5, -3];

  return (
    <section id="daily-photo" className="py-16 sm:py-24 px-4 overflow-hidden">
      <div className="mx-auto max-w-[1380px]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.18em] uppercase text-[#DF5A38]">
              <Camera className="w-3.5 h-3.5" />
              {copy.dailyEyebrow}
            </span>
            <h2 className="mt-2 font-serif text-[clamp(2rem,3.8vw,3.4rem)] font-semibold tracking-tight text-[#1A1816]">
              {copy.dailyTitle}
            </h2>
            <p className="mt-2 text-sm text-[#6B6258]">
              {prefs.lang === "ka"
                ? "დააწკაპუნე ნებისმიერ Polaroid-ზე გადასატრიალებლად და მარიამის შენიშვნის წასაკითხად."
                : "Click any Polaroid postcard to flip it in 3D and discover matching Bodiala routes."}
            </p>
          </div>

          <button
            type="button"
            onClick={shuffleCards}
            className="inline-flex items-center gap-2 self-start rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#1A1816] border border-[#1A1816]/8 shadow-modern-card hover:bg-[#1A1816] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{prefs.lang === "ka" ? "შემდეგი ფოტო" : "Rotate Postcards"}</span>
          </button>
        </div>

        {/* Interactive Polaroid Deck Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 py-4">
          {activeDeckOrder.slice(0, 5).map((photo, idx) => {
            const isFlipped = Boolean(flippedIds[photo.id]);
            const angle = tilts[idx % tilts.length];
            const title = prefs.lang === "ka" ? photo.titleKa : photo.titleEn;
            const caption = prefs.lang === "ka" ? photo.captionKa : photo.captionEn;
            const location = prefs.lang === "ka" ? photo.locationKa : photo.locationEn;

            return (
              <div
                key={photo.id}
                onClick={() => toggleFlip(photo.id)}
                className="group perspective-1600 h-[350px] cursor-pointer"
                style={{
                  transform: `rotate(${isFlipped ? 0 : angle}deg)`,
                  transition: "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                <div
                  className="relative w-full h-full preserve-3d transition-transform duration-700"
                  style={{
                    transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  {/* Front Polaroid */}
                  <div className="absolute inset-0 backface-hidden rounded-2xl bg-white p-3.5 pb-5 border border-[#1A1816]/8 shadow-modern-card group-hover:shadow-modern-dock transition-shadow flex flex-col">
                    <div className="relative flex-1 rounded-xl overflow-hidden bg-[#EFE9DF]">
                      <img
                        src={photo.imageUrl}
                        alt={title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-white/85 backdrop-blur-md px-2.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#1A1816]">
                        FLIP 3D
                      </span>
                    </div>
                    <div className="mt-3.5 px-1">
                      <div className="font-serif text-lg font-semibold text-[#1A1816] truncate">
                        {title}
                      </div>
                      <div className="font-mono text-[10px] text-[#6B6258] uppercase tracking-wider mt-0.5 truncate">
                        {location}
                      </div>
                    </div>
                  </div>

                  {/* Back Handwritten Postcard */}
                  <div
                    className="absolute inset-0 backface-hidden rounded-2xl bg-[#FFFDF8] p-5 border border-[#DF5A38]/30 shadow-modern-dock flex flex-col justify-between"
                    style={{ transform: "rotateY(180deg)" }}
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-[#1A1816]/10 pb-2">
                        <span className="font-mono text-[10px] font-bold text-[#DF5A38] uppercase tracking-wider">
                          #დღისფოტობოდიალასგან
                        </span>
                        <span className="w-7 h-7 rounded-full border border-[#DF5A38]/40 flex items-center justify-center font-mono text-[9px] text-[#DF5A38]">
                          BT
                        </span>
                      </div>
                      <h4 className="mt-3 font-serif text-xl font-semibold text-[#1A1816]">
                        {title}
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-[#6B6258]">
                        {caption}
                      </p>
                    </div>

                    <a
                      href={`/explore?q=${encodeURIComponent(photo.linkedCountry)}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center justify-between rounded-full bg-[#1A1816] hover:bg-[#DF5A38] text-white px-4 py-2.5 text-xs font-semibold transition-colors"
                    >
                      <span>
                        {prefs.lang === "ka"
                          ? `${photo.linkedCountry} ტურები`
                          : `Explore ${photo.linkedCountry}`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
