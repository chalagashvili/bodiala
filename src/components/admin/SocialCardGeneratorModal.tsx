import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Sparkles, X } from "lucide-react";
import { generateGeorgianFacebookPost } from "@/components/admin/fbGenerator";
import type { AgencySettings, Tour } from "@/types/tour";

interface SocialCardGeneratorModalProps {
  tour: Tour;
  settings: AgencySettings;
  onClose: () => void;
}

type CopyTab = "fb" | "ig" | "wa";
type CanvasFormat = "story" | "square";

export function SocialCardGeneratorModal({
  tour,
  settings,
  onClose,
}: SocialCardGeneratorModalProps) {
  const [copyTab, setCopyTab] = useState<CopyTab>("fb");
  const [format, setFormat] = useState<CanvasFormat>("story");
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://bodiala.ge";

  const fbCopy = generateGeorgianFacebookPost(tour, settings, origin);
  const igCopy = `✨ ${tour.titleKa}
🌍 ${tour.days} დღე / ${tour.nights} ღამე · ${tour.pricePerPersonGel.toLocaleString()}₾-დან
✈️ გაფრენა: ${tour.departureAirports.join(" / ")} · ${tour.mealPlan} · Booking ${tour.bookingRating.toFixed(1)}★

დაჯავშნე ონლაინ: ${origin}/tours/${tour.slug}
📞 ${settings.whatsappPhone} (მარიამი)

#ბოდიალათრეველი #BodialaTravel #ტურები #საგზურები #მოგზაურობა`;

  const waCopy = `✈️ *${tour.titleEn}* (${tour.days}D/${tour.nights}N)
💰 *${tour.pricePerPersonGel.toLocaleString()}₾* per person (${tour.mealPlan})
🛫 ${tour.flightInfo.outboundRoute} · Booking ${tour.bookingRating.toFixed(1)}★
🔗 ${origin}/tours/${tour.slug}`;

  const activeCopyText =
    copyTab === "fb" ? fbCopy : copyTab === "ig" ? igCopy : waCopy;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = 1080;
    const height = format === "story" ? 1920 : 1080;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawPoster = (img?: HTMLImageElement) => {
      // Warm travertine backdrop
      ctx.fillStyle = "#F6F2EB";
      ctx.fillRect(0, 0, width, height);

      // Cover image area
      const imgMargin = 56;
      const imgW = width - imgMargin * 2;
      const imgH = format === "story" ? 1060 : 540;
      const imgY = 175;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgMargin, imgY, imgW, imgH, 42);
      ctx.clip();

      if (img) {
        const scale = Math.max(imgW / img.width, imgH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(
          img,
          imgMargin + (imgW - dw) / 2,
          imgY + (imgH - dh) / 2,
          dw,
          dh
        );
      } else {
        const grad = ctx.createLinearGradient(0, imgY, width, imgY + imgH);
        grad.addColorStop(0, "#1C6DD0");
        grad.addColorStop(0.55, "#DF5A38");
        grad.addColorStop(1, "#1A1816");
        ctx.fillStyle = grad;
        ctx.fillRect(imgMargin, imgY, imgW, imgH);
      }

      // Vignette overlay at bottom of photo
      const overlay = ctx.createLinearGradient(0, imgY + imgH * 0.45, 0, imgY + imgH);
      overlay.addColorStop(0, "rgba(26,24,22,0)");
      overlay.addColorStop(1, "rgba(26,24,22,0.72)");
      ctx.fillStyle = overlay;
      ctx.fillRect(imgMargin, imgY, imgW, imgH);
      ctx.restore();

      // Header branding
      ctx.fillStyle = "#1A1816";
      ctx.font = "700 34px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("BODIALA TRAVEL", imgMargin, 108);

      ctx.fillStyle = "#DF5A38";
      ctx.font = "600 22px 'JetBrains Mono', monospace";
      ctx.fillText(`${tour.departureAirports.join("/")} · ${tour.days} DAYS`, width - 320, 106);

      // Price pill on photo
      const pillW = 350;
      const pillH = 92;
      const pillX = imgMargin + 36;
      const pillY = imgY + imgH - 130;
      ctx.fillStyle = "#DF5A38";
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 46);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 44px 'JetBrains Mono', monospace";
      ctx.fillText(`${tour.pricePerPersonGel.toLocaleString()} ₾`, pillX + 34, pillY + 60);

      // Booking badge on photo
      ctx.fillStyle = "#1C6DD0";
      ctx.beginPath();
      ctx.roundRect(width - imgMargin - 230, imgY + 34, 194, 58, 29);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 26px 'JetBrains Mono', monospace";
      ctx.fillText(`★ ${tour.bookingRating.toFixed(1)} / 10`, width - imgMargin - 204, imgY + 72);

      // Footer Title & Contact
      const textTop = imgY + imgH + 74;
      ctx.fillStyle = "#1A1816";
      ctx.font = "700 54px 'Cormorant Garamond', Georgia, serif";
      const safeTitle = tour.titleEn.slice(0, 34);
      ctx.fillText(safeTitle, imgMargin, textTop);

      ctx.fillStyle = "#6B6258";
      ctx.font = "500 28px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(
        `${tour.flightInfo.outboundRoute} · ${tour.mealPlan} · ${
          tour.flightInfo.checkedKg > 0
            ? `${tour.flightInfo.checkedKg}+${tour.flightInfo.carryOnKg}kg`
            : `${tour.flightInfo.carryOnKg}kg`
        } Luggage`,
        imgMargin,
        textTop + 58
      );

      // Dark bottom strip
      ctx.fillStyle = "#1A1816";
      ctx.beginPath();
      ctx.roundRect(imgMargin, height - 140, imgW, 88, 44);
      ctx.fill();
      ctx.fillStyle = "#F6F2EB";
      ctx.font = "600 26px 'JetBrains Mono', monospace";
      ctx.fillText(`📞 ${settings.whatsappPhone} · Mariami`, imgMargin + 38, height - 86);
      ctx.fillStyle = "#F6AC96";
      ctx.fillText("bodiala.ge", width - imgMargin - 210, height - 86);
    };

    const imgUrl = tour.images[0] || "/images/tours/positano-arch.jpg";
    const image = new Image();
    if (imgUrl.startsWith("http")) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => drawPoster(image);
    image.onerror = () => drawPoster();
    image.src = imgUrl;
  }, [tour, settings, format]);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(activeCopyText);
    } catch {
      // ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `bodiala-${tour.slug}-${format}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      // Fallback if external image tainted canvas: redraw typographic version cleanly
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#1A1816";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#F6F2EB";
      ctx.font = "700 54px serif";
      ctx.fillText(tour.titleEn.slice(0, 32), 64, 240);
      ctx.fillStyle = "#DF5A38";
      ctx.font = "800 64px monospace";
      ctx.fillText(`${tour.pricePerPersonGel.toLocaleString()} GEL`, 64, 340);
      const link = document.createElement("a");
      link.download = `bodiala-${tour.slug}-${format}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1816]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl rounded-[32px] bg-white p-6 sm:p-8 shadow-modern-dock max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#1A1816]/10 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DF5A38] text-white">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#1A1816]">
                1-Click Social Media & Story Studio
              </h3>
              <p className="text-xs text-[#6B6258]">{tour.titleEn}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F6F2EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Copy Generator */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex gap-1.5 bg-[#F6F2EB] p-1 rounded-full">
              {(
                [
                  { id: "fb", label: "Facebook Post (KA)" },
                  { id: "ig", label: "Instagram Caption" },
                  { id: "wa", label: "WhatsApp Snippet" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCopyTab(item.id)}
                  className={`flex-1 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                    copyTab === item.id
                      ? "bg-[#1A1816] text-white"
                      : "text-[#6B6258] hover:text-[#1A1816]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <textarea
              readOnly
              rows={15}
              value={activeCopyText}
              className="w-full rounded-2xl border border-[#1A1816]/12 bg-[#FAF7F2] p-4 font-sans text-xs leading-relaxed text-[#1A1816]"
            />

            <button
              type="button"
              onClick={handleCopyText}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] text-white py-3 text-xs font-semibold cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Copied to Clipboard ✓" : "Copy Formatted Post"}</span>
            </button>
          </div>

          {/* Right Live Story / Square Canvas Graphic */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5 bg-[#F6F2EB] p-1 rounded-full">
                {(
                  [
                    { id: "story", label: "IG Story (9:16)" },
                    { id: "square", label: "FB Card (1:1)" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      format === f.id ? "bg-[#1A1816] text-white" : "text-[#6B6258]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1816] hover:bg-[#DF5A38] text-white px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>
            </div>

            <div className="rounded-2xl bg-[#F6F2EB] p-4 flex items-center justify-center border border-[#1A1816]/8">
              <canvas
                ref={canvasRef}
                className="max-h-[400px] w-auto rounded-xl shadow-modern-card"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
