import { ArrowUpRight, Phone, MessageCircle } from "lucide-react";
import type { PublicSettings as AgencySettings } from "@/types/tour";
import { BodialaLogo } from "@/components/brand/BodialaLogo";
import { useClientPrefs } from "@/lib/clientStore";

export function EditorialFooter({ settings }: { settings: AgencySettings }) {
  const ka = useClientPrefs().lang === "ka";
  return (
    <footer id="contact" className="site-footer print:hidden">
      <div className="wrap">
        <div>
          <BodialaLogo variant="light" />
          <p>{ka ? settings.sloganKa : settings.sloganEn}</p>
        </div>
        <div>
          <a href={`tel:${settings.whatsappPhone}`}>
            <Phone size={17} />
            {settings.whatsappPhone}
          </a>
          <p>{ka ? settings.officeAddressKa : settings.officeAddressEn}</p>
        </div>
        <div>
          <a href={`https://wa.me/${settings.whatsappPhone.replace(/\D/g, "")}`}>
            <MessageCircle size={17} />
            WhatsApp
          </a>
          <a href="https://www.facebook.com/BodialaTravel/">
            Facebook <ArrowUpRight size={17} />
          </a>
        </div>
        <div className="copyright">
          <span>© {new Date().getFullYear()} Bodiala Travel</span>
          <a href="/admin">{ka ? "მართვის პანელი" : "Agency login"}</a>
        </div>
      </div>
    </footer>
  );
}
