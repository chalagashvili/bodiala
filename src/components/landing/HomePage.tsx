import { PublicPage, type PageProps } from "@/components/layout/PublicPage";
import type { DailyPhoto } from "@/types/tour";
import { SolarEditorialHero } from "./SolarEditorialHero";
import { KineticPortalTunnel } from "./KineticPortalTunnel";
import { FlightGlobeDepartureBoard } from "./FlightGlobeDepartureBoard";
import { MultiCityLookbookRail } from "./MultiCityLookbookRail";
import { FriendsSavingsPlayground } from "./FriendsSavingsPlayground";
import { DailyPhotoPolaroidWall } from "./DailyPhotoPolaroidWall";

export function HomePage({ photos, ...props }: PageProps & { photos: DailyPhoto[] }) {
  return (
    <PublicPage {...props} home>
      <SolarEditorialHero {...props} />
      <KineticPortalTunnel {...props} />
      <FlightGlobeDepartureBoard {...props} />
      <MultiCityLookbookRail {...props} />
      <FriendsSavingsPlayground {...props} />
      <DailyPhotoPolaroidWall photos={photos} />
    </PublicPage>
  );
}
