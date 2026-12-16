import type { ReactNode } from "react";
import { LanguageContext, type AppLanguage } from "@/lib/clientStore";
import type { PublicSettings as AgencySettings, PublicTour as Tour, TourSummary } from "@/types/tour";
import { Navbar } from "./Navbar";
import { ConciergeWidget } from "./ConciergeWidget";
import { EditorialFooter } from "@/components/landing/EditorialFooter";

export interface PageProps<T = Tour> {
  lang: AppLanguage;
  tours: T[];
  settings: AgencySettings;
}

export function PublicPage({
  lang,
  tours,
  settings,
  children,
  home = false,
}: PageProps<TourSummary> & { children: ReactNode; home?: boolean }) {
  return (
    <LanguageContext.Provider value={lang}>
      <Navbar home={home} tours={tours} settings={settings} />
      <main>{children}</main>
      <EditorialFooter settings={settings} />
      <ConciergeWidget settings={settings} />
    </LanguageContext.Provider>
  );
}
