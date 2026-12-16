import type { ComponentPropsWithoutRef } from "react";
import { photoSources } from "@/lib/photos";

type Props = Omit<ComponentPropsWithoutRef<"img">, "src" | "alt" | "sizes" | "srcSet"> & {
  src: string;
  alt: string;
  sizes: string;
};

export function Photo({ src, alt, sizes, loading = "lazy", decoding = "async", ...props }: Props) {
  const { width, height, avif, fallback } = photoSources(src);
  const image = (
    <img
      width={width}
      height={height}
      loading={loading}
      decoding={decoding}
      {...props}
      sizes={fallback ? sizes : undefined}
      srcSet={fallback}
      src={src}
      alt={alt}
    />
  );
  if (!avif) return image;
  return (
    <picture className="responsive-photo">
      <source type="image/avif" srcSet={avif} sizes={sizes} />
      {image}
    </picture>
  );
}
