import type { AgencySettings, Tour } from "@/types/tour";

export function generateGeorgianFacebookPost(
  tour: Tour,
  settings: AgencySettings,
  origin = "https://bodiala.ge"
): string {
  const tierLines = tour.hotelTiers.length
    ? tour.hotelTiers
        .map(
          (tier) =>
            `${"★".repeat(tier.stars)} ${tier.name} (${tier.mealPlan}) - ${
              tour.pricePerPersonGel + tier.priceDeltaGel
            } ლარი${tier.bookingUrl ? `\n⇢ ${tier.bookingUrl}` : ""}`
        )
        .join("\n\n")
    : `${"★".repeat(tour.hotelStars)} ${tour.titleKa} - ${tour.pricePerPersonGel} ლარი${
        tour.bookingUrl ? `\n⇢ ${tour.bookingUrl}` : ""
      }`;

  const incLines = tour.inclusionsKa.map((i) => `✓ ${i}`).join("\n");

  return `✈️ ${tour.titleKa} 🔥
🔵 ${tour.days} დღე / ${tour.nights} ღამე - ${tour.pricePerPersonGel.toLocaleString("en-US")} ლარი 🔥
${tour.flags.isFourFriendsDeal ? '🔵 "ოთხი მეგობრის აქცია" 🧳\n' : ""}🔵 ჩვენთან საუკეთესო ფასებია 😎

${tierLines}

⬇️
⬇️⬇️
⬇️⬇️⬇️

☞ ღირებულებაში შედის:

${incLines}

☞ ფასი მოცემულია 1 ადამიანზე
☞ დაჯავშნეთ ონლაინ ან შეარჩიეთ თარიღები საიტზე:
🌐 ${origin}/tours/${tour.slug}

☞ საგზურის დასაჯავშნად მოგვწერეთ ან დაგვიკავშირდით:

☏ ${settings.whatsappPhone} - მარიამი
☞ ${settings.officeAddressKa}`;
}
