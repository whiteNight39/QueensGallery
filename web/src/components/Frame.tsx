import { forwardRef, useEffect, useRef, useState } from "react";
import type { Product, ProductOption } from "../data";
import { frameFor, photoFor } from "../photos";
import type { FrameShape } from "../photos";
import { Logomark } from "./Brand";

type Status = "wait" | "in" | "off";

/** Tracks one <img>: "wait" until it loads, "in" once it has, "off" if there is no src or it failed. Handles images already in the cache. */
export function usePhoto(src?: string) {
  const [status, setStatus] = useState<Status>(src ? "wait" : "off");
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!src) {
      setStatus("off");
      return;
    }
    setStatus("wait");
    const img = ref.current;
    if (img?.complete) setStatus(img.naturalWidth > 0 ? "in" : "off");
  }, [src]);
  return {
    status,
    ref: ref as React.RefObject<HTMLImageElement>,
    onLoad: () => setStatus("in"),
    onError: () => setStatus("off"),
  };
}

interface FrameProps {
  product?: Product; // undefined = the brand placeholder
  option?: ProductOption;
  shape?: FrameShape | "thumb"; // default: frameFor(product, option); "thumb" = small circle for any product
  sizes?: string; // the <img sizes> value. Default "80px" for "thumb"; required for every other shape
  className?: string;
  alt?: string; // default: product name (+ ", " + option label when the product has several options). "" for thumbnails beside their text.
  eager?: boolean; // default false: loading="lazy"
  children?: React.ReactNode; // rendered after the image (e.g. the picture-light beam)
  style?: React.CSSProperties;
}

/** A photo box with a fixed shape, a placeholder while loading and the brand placeholder if the photo fails. */
export const Frame = forwardRef<HTMLDivElement, FrameProps>(function Frame(
  { product, option, shape, sizes, className, alt, eager, children, style },
  outerRef,
) {
  const photo = product ? photoFor(product, option) : undefined;
  const { status, ref, onLoad, onError } = usePhoto(photo?.src);
  const kind: FrameShape | "thumb" = shape ?? (product ? frameFor(product, option) : "round");
  const imgSizes = sizes ?? (kind === "thumb" ? "80px" : undefined);
  const text =
    alt ?? (product ? product.name + (product.options.length > 1 && option ? ", " + option.label : "") : "");
  const cls = [
    "ph",
    "frame",
    "frame--" + kind,
    status === "in" ? "is-in" : status === "off" ? "is-off" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div ref={outerRef} className={cls} style={style}>
      {photo && status !== "off" && (
        <img
          ref={ref}
          key={photo.src}
          src={photo.src}
          srcSet={photo.srcSet}
          sizes={imgSizes}
          alt={text}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onLoad={onLoad}
          onError={onError}
        />
      )}
      {status === "off" && (
        <div className="frame__blank pat">
          <Logomark />
        </div>
      )}
      {children}
    </div>
  );
});
