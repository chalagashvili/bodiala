import manifest from "@/generated/photos.json";
type Photo = { id: string; width: number; height: number; sizes: number[]; webp: number[] };
const files: Record<string, Photo> = manifest;
export const archPhoto = "/images/tours/positano-arch.jpg";
export const archSizes =
  "(max-width: 760px) and (max-height:700px) clamp(165px,28svh,194px), (max-width: 760px) clamp(194px, min(54vw, 29svh), 265px), (max-width: 960px) and (orientation:portrait) min(36vw,27svh), (max-width: 960px) 25.5vw, clamp(238px, min(24vw, 35svh), 390px)";
export const tourSizes = "(max-width: 860px) 92vw, (max-width: 1100px) 50vw, min(54vw, 840px)";
export const cardSizes =
  "(max-width: 600px) 90vw, (max-width: 1023px) 44vw, (max-width: 1330px) 32vw, min(23vw, 340px)";
export const uploadWidths = [160, 360, 540, 800, 1152] as const;

export function photoSources(src: string) {
  const photo = files[src];
  if (photo) {
    const variants = (widths: number[], ext: string) =>
      widths.map((w) => `/_photos/${photo.id}-${w}.${ext} ${w}w`).join(", ");
    return {
      width: photo.width,
      height: photo.height,
      avif: variants(photo.sizes, "avif"),
      fallback: variants(photo.webp, "webp"),
    };
  }
  if (/^\/api\/uploads\/[a-z0-9_.-]+$/i.test(src)) {
    return { fallback: uploadWidths.map((w) => `${src}?w=${w} ${w}w`).join(", ") };
  }
  return {};
}
