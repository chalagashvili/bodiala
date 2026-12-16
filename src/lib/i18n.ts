import type { AppLanguage } from "./clientStore";
import type { MealPlan, PublicTour as Tour, TravelerMode } from "@/types/tour";

export const groupNames = {
  ka: { solo: "1 მგზავრი", pair: "2 მგზავრი", friends4: "4 მეგობარი", family2plus2: "2 უფროსი და 2 ბავშვი" },
  en: {
    solo: "1 traveler",
    pair: "2 travelers",
    friends4: "4 friends",
    family2plus2: "2 adults and 2 children",
  },
} satisfies Record<AppLanguage, Record<TravelerMode, string>>;

export const meals = {
  ka: {
    RO: "კვების გარეშე",
    BB: "საუზმე",
    HB: "ორჯერადი კვება",
    AI: "ყველაფერი შედის",
    UAL: "ულტრა ოლ ინკლუზივი",
  },
  en: { RO: "Room only", BB: "Breakfast", HB: "Half board", AI: "All inclusive", UAL: "Ultra all inclusive" },
} satisfies Record<AppLanguage, Record<MealPlan, string>>;

export const airports = {
  ka: { TBS: "თბილისი", KUT: "ქუთაისი", ALL: "ყველა" },
  en: { TBS: "Tbilisi", KUT: "Kutaisi", ALL: "All" },
};

export function duration(tour: Tour, lang: AppLanguage) {
  const { days, nights } = tour;
  return lang === "ka"
    ? `${days} დღე · ${nights} ღამე`
    : `${days} day${days === 1 ? "" : "s"} · ${nights} night${nights === 1 ? "" : "s"}`;
}

export function origin(tour: Tour, lang: AppLanguage) {
  const both = tour.departureAirports.length > 1;
  const tbs = tour.departureAirports.includes("TBS");
  if (lang === "ka") return both ? "თბილისიდან ან ქუთაისიდან" : tbs ? "თბილისიდან" : "ქუთაისიდან";
  return both ? "From Tbilisi or Kutaisi" : tbs ? "From Tbilisi" : "From Kutaisi";
}

export const cover = (tour: Pick<Tour, "images">) => tour.images[0] || "/images/lake-como.webp";

export const months = {
  ka: [
    "იანვარი",
    "თებერვალი",
    "მარტი",
    "აპრილი",
    "მაისი",
    "ივნისი",
    "ივლისი",
    "აგვისტო",
    "სექტემბერი",
    "ოქტომბერი",
    "ნოემბერი",
    "დეკემბერი",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};
export function monthLabel(key: string, lang: AppLanguage) {
  const [y, m] = key.split("-");
  return months[lang][Number(m) - 1] ? `${months[lang][Number(m) - 1]} ${y}` : key;
}
