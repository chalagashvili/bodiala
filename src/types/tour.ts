export type DepartureAirport = "TBS" | "KUT";
export type MealPlan = "RO" | "BB" | "HB" | "AI" | "UAL";
export type TravelerMode = "solo" | "pair" | "friends4" | "family2plus2";
export type TourCategory =
  "beach-all-inclusive" | "euro-city-break" | "multi-city" | "family-magic" | "seasonal-carnival";

export interface GroupPricing {
  solo: number;
  pair: number;
  friends4: number;
  family2plus2: number;
}

export interface MonthlyPrice {
  month: string;
  labelEn: string;
  labelKa: string;
  priceGel: number;
}

export interface HotelTier {
  id: string;
  name: string;
  labelEn: string;
  labelKa: string;
  stars: number;
  mealPlan: MealPlan;
  bookingUrl?: string;
  priceDeltaGel: number;
}

export interface MultiCityStop {
  cityEn: string;
  cityKa: string;
  nights: number;
  hotelName: string;
  bookingUrl?: string;
  transportToNext?: string;
}

export interface FlightInfo {
  airline: string;
  direct: boolean;
  outboundRoute: string;
  outboundTime: string;
  returnTime: string;
  checkedKg: number;
  carryOnKg: number;
  handbagKg: number;
}

export interface TourFlags {
  isFourFriendsDeal: boolean;
  isAdultsOnly: boolean;
  isFamilySpecial: boolean;
  isFlashDeal: boolean;
  transferIncluded: boolean;
  insuranceIncluded: boolean;
  parkTicketIncluded: boolean;
  isMultiCity: boolean;
}

export interface Tour {
  id: string;
  slug: string;
  titleEn: string;
  titleKa: string;
  subtitleEn: string;
  subtitleKa: string;
  descriptionEn: string;
  descriptionKa: string;
  category: TourCategory;
  countryEn: string;
  countryKa: string;
  destinationCityEn: string;
  destinationCityKa: string;
  lat: number;
  lng: number;
  departureAirports: DepartureAirport[];
  days: number;
  nights: number;
  mealPlan: MealPlan;
  hotelStars: number;
  bookingRating: number;
  bookingReviewCount: number;
  bookingUrl: string;
  baseOperatorPriceGel: number;
  markupGel: number;
  pricePerPersonGel: number;
  oldPriceGel: number | null;
  groupPricing: GroupPricing;
  monthlyPrices: MonthlyPrice[];
  hotelTiers: HotelTier[];
  multiCityStops: MultiCityStop[];
  flightInfo: FlightInfo;
  inclusionsEn: string[];
  inclusionsKa: string[];
  exclusionsEn: string[];
  exclusionsKa: string[];
  images: string[];
  tags: string[];
  flags: TourFlags;
  seatsLeft: number | null;
  featuredInPortal: boolean;
  portalOrder: number;
  status: "published" | "draft";
  source: "manual" | "novatour";
  novatourSessionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  author: "visitor" | "agency";
  text: string;
  at: string;
}

export interface Lead {
  id: string;
  tourId: string | null;
  tourTitle: string;
  customerName: string;
  phone: string;
  email: string;
  travelerMode: TravelerMode;
  preferredMonth: string;
  hotelTier: string;
  estimatedTotalGel: number;
  notes: string;
  operatorNotes?: string;
  installmentBank?: string;
  installmentMonths?: number;
  source: "booking" | "ai_brief" | "message";
  messages?: ChatMessage[];
  readAt?: string | null;
  starred?: boolean;
  lastMessageAt?: string;
  chatClosedAt?: string;
  status: "new" | "contacted" | "confirmed" | "archived";
  createdAt: string;
}

export interface DailyPhoto {
  id: string;
  titleEn: string;
  titleKa: string;
  locationEn: string;
  locationKa: string;
  captionEn: string;
  captionKa: string;
  imageUrl: string;
  linkedCountry: string;
  createdAt: string;
}

export interface AgencySettings {
  whatsappPhone: string;
  officeAddressEn: string;
  officeAddressKa: string;
  defaultMarkupGel: number;
  eurRate: number;
  usdRate: number;
  sloganEn: string;
  sloganKa: string;
}

export interface ParsedIntent {
  destinations: string[];
  maxBudgetGel: number | null;
  travelerMode: TravelerMode | null;
  departureAirport: DepartureAirport | null;
  mealPlan: MealPlan | null;
  minStars: number | null;
  durationRange: "3-4" | "5-7" | "8-9" | null;
  month: string | null;
  vibes: string[];
  summaryEn: string;
  summaryKa: string;
}

export type PublicTour = Omit<Tour, "baseOperatorPriceGel" | "markupGel" | "novatourSessionId">;
export type TourSummary = Pick<
  PublicTour,
  "id" | "slug" | "titleKa" | "titleEn" | "images" | "groupPricing" | "pricePerPersonGel" | "monthlyPrices" | "hotelTiers"
>;
export type PublicSettings = Omit<AgencySettings, "defaultMarkupGel">;

export interface AiScoredTour {
  tour: PublicTour;
  matchScore: number;
  matchReasonEn: string;
  matchReasonKa: string;
}

export interface AiSearchResponse {
  query: string;
  parsedIntent: ParsedIntent;
  results: AiScoredTour[];
  aiProvider: "local-nlp" | "gemini";
}
