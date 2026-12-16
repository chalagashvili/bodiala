import { ArrowUpRight, MapPin, MessageCircle, Phone } from "lucide-react";
import { BodialaLogo } from "@/components/brand/BodialaLogo";
import type { AgencySettings } from "@/types/tour";
import { useClientPrefs } from "@/lib/clientStore";

interface EditorialFooterProps {
  settings: AgencySettings;
}

export function EditorialFooter({ settings }: EditorialFooterProps) {
  const prefs = useClientPrefs();
  const cleanWa = settings.whatsappPhone.replace(/[^0-9]/g, "");

  return (
    <footer className="mt-12 bg-[#1A1816] text-[#F6F2EB] pt-16 pb-10 px-4">
      <div className="mx-auto max-w-[1380px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-white/12">
          <div className="lg:col-span-6">
            <BodialaLogo variant="light" />
            <h2 className="mt-6 font-serif text-[clamp(2.1rem,4vw,3.6rem)] font-medium leading-[1.02] tracking-tight text-white">
              {prefs.lang === "ka" ? settings.sloganKa : settings.sloganEn}
            </h2>
            <p className="mt-4 text-sm text-white/70 max-w-md leading-relaxed">
              {prefs.lang === "ka"
                ? "ბოდიალა თრეველი (შპს ბოდიალი) — სერტიფიცირებული ტურისტული სააგენტო თბილისში. 50,447+ გამომწერი Facebook-ზე."
                : "Licensed Georgian tour agency (LLC Bodiali) crafting effortless European multi-city escapes and 5★ All-Inclusive holidays."}
            </p>
          </div>

          <div className="lg:col-span-3 space-y-3 text-sm">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F6AC96]">
              TBILISI CONCIERGE
            </div>
            <div className="flex items-start gap-2.5 text-white/85">
              <MapPin className="w-4 h-4 text-[#DF5A38] shrink-0 mt-0.5" />
              <span>
                {prefs.lang === "ka"
                  ? settings.officeAddressKa
                  : settings.officeAddressEn}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-white/85">
              <Phone className="w-4 h-4 text-[#DF5A38] shrink-0" />
              <a href={`tel:${settings.whatsappPhone}`} className="hover:text-white">
                {settings.whatsappPhone} · Mariami
              </a>
            </div>
            <div className="pt-2">
              <a
                href={`https://wa.me/${cleanWa}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] text-white px-5 py-2.5 text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Mariami</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-2.5 text-sm">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F6AC96]">
              EXPLORE
            </div>
            <ul className="space-y-2 text-white/80">
              <li>
                <a href="/explore" className="hover:text-white inline-flex items-center gap-1">
                  <span>AI Trip Studio</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </li>
              <li>
                <a href="/#portal" className="hover:text-white">
                  3D Kinetic Portal
                </a>
              </li>
              <li>
                <a href="/admin" className="hover:text-white">
                  Agency Admin & Novatour Sync
                </a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/BodialaTravel/"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white inline-flex items-center gap-1"
                >
                  <span>Facebook (50,447+ Followers)</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-white/50 font-mono">
          <span>© {new Date().getFullYear()} BODIALA TRAVEL AGENCY · TBILISI, GEORGIA</span>
          <span>SOLAR EDITORIAL × KINETIC PORTAL</span>
        </div>
      </div>
    </footer>
  );
}
