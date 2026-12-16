import type { DepartureAirport } from "@/types/tour";

export interface VisaAndSeasonInfo {
  visaBadgeEn: string;
  visaBadgeKa: string;
  docHintEn: string;
  docHintKa: string;
  flightDurationEn: string;
  flightDurationKa: string;
  climateEn: string;
  climateKa: string;
}

export const GEORGIAN_BANKS = [
  { id: "TBC Bank", labelEn: "TBC Bank", labelKa: "თიბისი ბანკი" },
  { id: "Bank of Georgia", labelEn: "Bank of Georgia", labelKa: "საქართველოს ბანკი" },
  { id: "Credo Bank", labelEn: "Credo Bank", labelKa: "კრედო ბანკი" },
] as const;

export const INSTALLMENT_TERMS = [3, 6, 12, 24] as const;

export function calculateMonthlyInstallment(totalGel: number, months: number): number {
  if (!months || months <= 0) return totalGel;
  return Math.ceil(totalGel / months);
}

export function getGeorgiaTravelInfo(countryEn: string, airports: DepartureAirport[]): VisaAndSeasonInfo {
  const c = countryEn.toLowerCase();
  const ap = airports[0] || "TBS";

  if (c.includes("turkey") || c.includes("თურქ")) {
    return {
      visaBadgeEn: "Visa-Free · Georgian ID Card OK",
      visaBadgeKa: "უვიზო მიმოსვლა",
      docHintEn: "Valid Georgian ID card or Passport (6+ mo)",
      docHintKa: "თან იქონიე მოქმედი პირადობის მოწმობა ან პასპორტი",
      flightDurationEn: `~2h 15m direct from ${ap}`,
      flightDurationKa: `~2 სთ 15 წთ პირდაპირი (${ap})`,
      climateEn: "Mediterranean Sun · 24–33°C",
      climateKa: "ხმელთაშუა ზღვის მზე · 24–33°C",
    };
  }

  if (c.includes("egypt") || c.includes("ეგვიპტ")) {
    return {
      visaBadgeEn: "Free Sinai Stamp at Sharm (15 Days)",
      visaBadgeKa: "სინაის ნახევარკუნძულის შტამპი (15 დღე)",
      docHintEn: "Biometric Georgian Passport (6+ mo validity)",
      docHintKa: "ბიომეტრიული პასპორტი, რომელსაც მოქმედების ვადა მინიმუმ 6 თვე აქვს",
      flightDurationEn: `~3h 25m direct from ${ap}`,
      flightDurationKa: `~3 სთ 25 წთ პირდაპირი (${ap})`,
      climateEn: "Warm Red Sea Year-Round · 24–32°C",
      climateKa: "თბილი წითელი ზღვა · 24–32°C",
    };
  }

  if (c.includes("uae") || c.includes("dubai") || c.includes("ემირატ")) {
    return {
      visaBadgeEn: "Visa-Free UAE (90 Days)",
      visaBadgeKa: "უვიზო საამიროებში (90 დღე)",
      docHintEn: "Biometric Georgian Passport (6+ mo validity)",
      docHintKa: "ბიომეტრიული პასპორტი, რომელსაც მოქმედების ვადა მინიმუმ 6 თვე აქვს",
      flightDurationEn: `~3h 30m direct from ${ap}`,
      flightDurationKa: `~3 სთ 30 წთ პირდაპირი (${ap})`,
      climateEn: "Desert Sun & Sea · 25–35°C",
      climateKa: "მზიანი სანაპირო · 25–35°C",
    };
  }

  if (
    c.includes("italy") ||
    c.includes("france") ||
    c.includes("spain") ||
    c.includes("austria") ||
    c.includes("czech") ||
    c.includes("hungary") ||
    c.includes("portugal") ||
    c.includes("germany") ||
    c.includes("greece")
  ) {
    return {
      visaBadgeEn: "Visa-Free Schengen (90 / 180 Days)",
      visaBadgeKa: "შენგენის ზონაში უვიზოდ, 180 დღეში მაქსიმუმ 90 დღით",
      docHintEn: "Biometric Passport + Bodiala Insurance & Hotel Voucher",
      docHintKa: "ბიომეტრიული პასპორტი, დაზღვევა და სასტუმროს ჯავშანი",
      flightDurationEn: `~3h 45m–4h 40m from ${ap}`,
      flightDurationKa: `~3 სთ 45 წთ–4 სთ 40 წთ (${ap})`,
      climateEn: "European Heritage Season · 12–26°C",
      climateKa: "12–26°C",
    };
  }

  return {
    visaBadgeEn: "Travel Entry Guidance by Bodiala",
    visaBadgeKa: "სავიზო კონსულტაცია ბოდიალასგან",
    docHintEn: "Mariami checks exact entry requirements before booking",
    docHintKa: "მარიამი დაგეხმარება საჭირო საბუთების გადამოწმებაში",
    flightDurationEn: `Departing ${ap}`,
    flightDurationKa: `გაფრენა ${ap}-დან`,
    climateEn: "Seasonal Escape",
    climateKa: "სეზონური მოგზაურობა",
  };
}
