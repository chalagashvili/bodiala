import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Compass,
  Heart,
  Menu,
  MessageCircle,
  Search,
  Sparkles,
  Trash2,
  X,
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
import { t } from "@/lib/i18n";
import type { AgencySettings, Tour } from "@/types/tour";

interface NavbarProps {
  currentPath?: string;
  tourCount?: number;
  tours?: Tour[];
  settings?: AgencySettings;
}

export function Navbar({
  currentPath = "/",
  tourCount = 10,
  tours = [],
  settings,
}: NavbarProps) {
  const prefs = useClientPrefs();
  const copy = t(prefs.lang);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(100, Math.round((window.scrollY / maxScroll) * 100)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const savedTours = useMemo(
    () => tours.filter((item) => prefs.savedIds.includes(item.id)),
    [tours, prefs.savedIds]
  );

  const rates = settings
    ? { eurRate: settings.eurRate, usdRate: settings.usdRate }
    : { eurRate: 2.95, usdRate: 2.72 };
  const cleanWa = (settings?.whatsappPhone || "+995555152152").replace(
    /[^0-9]/g,
    ""
  );
  const shortlistWa = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hello Mariami! Here is my Bodiala shortlist:\n${savedTours
      .map((s) => `- ${s.titleEn} (${s.pricePerPersonGel}₾/pp)`)
      .join("\n")}`
  )}`;

  const navLinks = [
    { href: "/#portal", label: copy.navPortal, active: currentPath === "/" },
    {
      href: "/explore",
      label: copy.navExplore,
      active: currentPath.startsWith("/explore"),
    },
    { href: "/#multicity", label: copy.navMultiCity, active: false },
    { href: "/#daily-photo", label: copy.navDailyPhoto, active: false },
    { href: "/admin", label: copy.navAdmin, active: currentPath.startsWith("/admin") },
  ];

  return (
    <>
      {/* 2px Scroll Progress Hairline */}
      <div className="print:hidden fixed top-0 left-0 right-0 z-[60] h-[2.5px] bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-[#DF5A38] via-[#E58D4E] to-[#1C6DD0] transition-[width] duration-100"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      <header className="print:hidden sticky top-0 z-50 px-4 pt-3 pb-2 pointer-events-none">
        <div className="mx-auto max-w-[1400px] flex items-center justify-between gap-2.5 pointer-events-auto">
          {/* Left Logo Pill */}
          <a
            href="/"
            className="inline-flex items-center rounded-full bg-white/88 backdrop-blur-xl px-4 py-2 border border-[#1A1816]/8 shadow-modern-card hover:scale-[1.01] transition-transform"
          >
            <BodialaLogo variant="dark" />
          </a>

          {/* Center Segmented Floating Glass Pill */}
          <nav className="hidden lg:flex items-center gap-1 rounded-full bg-white/85 backdrop-blur-xl p-1.5 border border-[#1A1816]/8 shadow-modern-card">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`px-3.5 py-2 rounded-full text-[13px] font-medium transition-all ${
                  link.active
                    ? "bg-[#1A1816] text-[#F6F2EB] shadow-sm"
                    : "text-[#1A1816]/75 hover:text-[#1A1816] hover:bg-[#F6F2EB]/80"
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Controls & Live Pill */}
          <div className="flex items-center gap-2">
            {/* Live Status + Airport + Locale Pill */}
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/86 backdrop-blur-xl px-3 py-1.5 border border-[#1A1816]/8 shadow-modern-card text-[12px]">
              <span className="hidden 2xl:inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#1A1816]/80 pr-2 border-r border-[#1A1816]/10">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                {copy.liveBadge}
              </span>

              {/* Airport Quick Filter */}
              <div className="flex items-center gap-0.5 bg-[#F6F2EB] rounded-full p-0.5">
                {(["ALL", "TBS", "KUT"] as const).map((ap) => (
                  <button
                    key={ap}
                    type="button"
                    onClick={() => setPreferredAirport(ap)}
                    className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                      prefs.preferredAirport === ap
                        ? "bg-[#1A1816] text-white"
                        : "text-[#6B6258] hover:text-[#1A1816]"
                    }`}
                  >
                    {ap === "ALL" ? "ALL" : ap}
                  </button>
                ))}
              </div>

              {/* Language Switch */}
              <button
                type="button"
                onClick={() => setLang(prefs.lang === "en" ? "ka" : "en")}
                className="px-2 py-0.5 rounded-full font-semibold text-[#1A1816] hover:bg-[#F6F2EB] transition-colors cursor-pointer"
                title="Switch Language"
              >
                {prefs.lang === "en" ? "ქარ" : "EN"}
              </button>

              {/* Currency Switch */}
              <button
                type="button"
                onClick={() =>
                  setCurrency(
                    prefs.currency === "GEL"
                      ? "EUR"
                      : prefs.currency === "EUR"
                        ? "USD"
                        : "GEL"
                  )
                }
                className="px-2 py-0.5 rounded-full font-mono font-semibold text-[#6B6258] hover:text-[#1A1816] hover:bg-[#F6F2EB] transition-colors cursor-pointer"
                title="Switch Currency"
              >
                {prefs.currency === "GEL" ? "₾ GEL" : prefs.currency === "EUR" ? "€ EUR" : "$ USD"}
              </button>
            </div>

            {/* ⌘K Concierge Search Trigger */}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("bodiala:open-concierge"))}
              title="Open 24/7 AI Concierge (⌘K)"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-white/88 backdrop-blur-xl px-3 py-2 border border-[#1A1816]/8 shadow-modern-card text-xs font-semibold text-[#1A1816] hover:border-[#DF5A38] cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#DF5A38]" />
              <span className="font-mono text-[10px] text-[#6B6258]">⌘K</span>
            </button>

            {/* Saved Trips Heart Button */}
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label="Open Saved Shortlist"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/90 backdrop-blur-xl border border-[#1A1816]/8 shadow-modern-card text-[#1A1816] hover:text-[#DF5A38] cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${
                  savedTours.length > 0 ? "fill-[#DF5A38] text-[#DF5A38]" : ""
                }`}
              />
              {savedTours.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#DF5A38] text-white font-mono text-[10px] font-bold flex items-center justify-center">
                  {savedTours.length}
                </span>
              )}
            </button>

            {/* Primary Terracotta CTA */}
            <a
              href="/explore"
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c94c2c] text-white px-5 py-2.5 text-[13px] font-semibold shadow-[0_12px_28px_-6px_rgba(223,90,56,0.52),0_4px_12px_rgba(26,20,14,0.12)] transition-all hover:-translate-y-0.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {copy.exploreBtn} ({tourCount})
              </span>
            </a>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/90 backdrop-blur-xl border border-[#1A1816]/10 shadow-modern-card text-[#1A1816]"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileOpen && (
          <div className="lg:hidden mt-2 mx-auto max-w-md rounded-3xl bg-white/95 backdrop-blur-xl p-4 border border-[#1A1816]/10 shadow-modern-dock pointer-events-auto">
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-2xl text-sm font-medium text-[#1A1816] hover:bg-[#F6F2EB]"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-[#1A1816]/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLang(prefs.lang === "en" ? "ka" : "en")}
                  className="px-3 py-1.5 rounded-full bg-[#F6F2EB] text-xs font-semibold"
                >
                  {prefs.lang === "en" ? "ქართული" : "English"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrency(prefs.currency === "GEL" ? "EUR" : "GEL")
                  }
                  className="px-3 py-1.5 rounded-full bg-[#F6F2EB] font-mono text-xs font-semibold"
                >
                  {prefs.currency}
                </button>
              </div>
              <a
                href="/explore"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#DF5A38] text-white px-4 py-2 text-xs font-semibold"
              >
                <Compass className="w-3.5 h-3.5" />
                {copy.exploreBtn}
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Saved Wishlist Slide-Over Drawer */}
      {wishlistOpen && (
        <div
          className="print:hidden fixed inset-0 z-[70] bg-[#1A1816]/45 backdrop-blur-sm flex justify-end"
          onClick={() => setWishlistOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FAF7F2] h-full p-6 shadow-modern-dock flex flex-col justify-between overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#1A1816]/10 pb-4">
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#1A1816]">
                    {prefs.lang === "ka" ? "შენახული ტურები" : "Saved Trip Shortlist"}
                  </h3>
                  <p className="text-xs text-[#6B6258]">
                    {savedTours.length}{" "}
                    {prefs.lang === "ka" ? "არჩეული საგზური" : "saved escapes"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWishlistOpen(false)}
                  className="w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {savedTours.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <Heart className="w-10 h-10 text-[#DF5A38]/40 mx-auto" />
                  <p className="text-sm text-[#6B6258]">
                    {prefs.lang === "ka"
                      ? "დააჭირე ♡ გულს ნებისმიერ ტურზე შესანახად."
                      : "Tap the ♡ icon on any tour card to build your personal shortlist."}
                  </p>
                  <a
                    href="/explore"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1816] text-white px-5 py-2.5 text-xs font-semibold"
                  >
                    <span>Explore Tours</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {savedTours.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-white p-3 border border-[#1A1816]/8 shadow-modern-card flex items-center gap-3"
                    >
                      <img
                        src={item.images[0]}
                        alt={item.titleEn}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <a
                          href={`/tours/${item.slug}`}
                          className="font-serif text-lg font-semibold text-[#1A1816] hover:text-[#DF5A38] block truncate"
                        >
                          {prefs.lang === "ka" ? item.titleKa : item.titleEn}
                        </a>
                        <div className="font-mono text-xs font-bold text-[#DF5A38]">
                          {formatMoney(item.pricePerPersonGel, prefs.currency, rates)} / pp ·{" "}
                          {item.days}D
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSavedId(item.id)}
                        className="w-8 h-8 rounded-full bg-[#F6F2EB] text-[#6B6258] hover:text-red-600 flex items-center justify-center shrink-0 cursor-pointer"
                        aria-label="Remove saved tour"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {savedTours.length > 0 && (
              <div className="pt-4 border-t border-[#1A1816]/10 space-y-2.5">
                <a
                  href={shortlistWa}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#DF5A38] hover:bg-[#c84a29] text-white py-3 text-xs font-semibold shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {prefs.lang === "ka"
                      ? "გაუგზავნე არჩეულები მარიამს WhatsApp-ში"
                      : "Send My Shortlist to Mariami"}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => clearSavedIds()}
                  className="w-full text-center text-xs font-semibold text-[#6B6258] hover:text-[#1A1816] py-1 cursor-pointer"
                >
                  Clear Shortlist
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
