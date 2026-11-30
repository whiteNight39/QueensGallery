import { forwardRef, useEffect, useState } from "react";
import type { Ref } from "react";
import type { Product, ProductOption } from "../data";
import { frameFor, photoFor } from "../photos";
import { Logomark } from "./Brand";
import { usePhoto } from "./Frame";

interface CakeProps {
  product?: Product; // undefined = an empty disc (loading)
  option?: ProductOption; // the selected option; undefined = the product's highest-priced option
  sizes: string; // <img sizes>
  eager?: boolean; // true for the plinth cake of the entrance: loading="eager" and fetchPriority="high"
  alt?: string; // default ""
  turnRef?: Ref<HTMLImageElement>; // the round photo, which the room turns
  live?: boolean; // adds class "is-live": the room is driving this cake
}

const highest = (options: ProductOption[]) =>
  options.reduce<ProductOption | undefined>((top, o) => (!top || o.price > top.price ? o : top), undefined);

/** The round cake under the lamp. Every class on .cake is rendered from props and state; nothing may add classes to it by script. */
export const Cake = forwardRef<HTMLDivElement, CakeProps>(function Cake(
  { product, option, sizes, eager, alt = "", turnRef, live },
  outerRef,
) {
  const selected = option ?? (product ? highest(product.options) : undefined);

  // The round photo is the one of the largest round option (or of the largest option when all are loaves).
  const round = product
    ? highest(product.options.filter((o) => frameFor(product, o) !== "loaf")) ?? highest(product.options)
    : undefined;
  const roundPhoto = product ? photoFor(product, round) : undefined;

  // A loaf photo exists only when the product has a loaf option whose photo differs from the round one.
  const loafOption = product ? product.options.find((o) => frameFor(product, o) === "loaf") : undefined;
  const loafPhoto = product && loafOption ? photoFor(product, loafOption) : undefined;
  const hasLoafPhoto = !!loafPhoto && loafPhoto.src !== roundPhoto?.src;
  const isLoaf = !!product && !!selected && frameFor(product, selected) === "loaf" && hasLoafPhoto;

  // Download the loaf photo only once somebody has picked the loaf.
  const [loafSeen, setLoafSeen] = useState(false);
  useEffect(() => {
    if (isLoaf) setLoafSeen(true);
  }, [isLoaf]);

  const { status, ref, onLoad, onError } = usePhoto(roundPhoto?.src);
  const setRound = (node: HTMLImageElement | null) => {
    (ref as { current: HTMLImageElement | null }).current = node;
    if (typeof turnRef === "function") turnRef(node);
    else if (turnRef) (turnRef as { current: HTMLImageElement | null }).current = node;
  };

  const imgClass = "cake__img" + (product ? (status === "in" ? " is-in" : status === "off" ? " is-off" : "") : "");
  const cls = "cake" + (isLoaf ? " is-loaf" : "") + (live ? " is-live" : "");

  return (
    <div ref={outerRef} className={cls}>
      <div className="cake__tilt">
        <i className="cake__shadow" aria-hidden="true" />
        <div className={imgClass}>
          {product && status === "off" && (
            <div className="frame__blank pat">
              <Logomark />
            </div>
          )}
          {product && roundPhoto && status !== "off" && (
            <img
              ref={setRound}
              key={roundPhoto.src}
              className="roundimg"
              src={roundPhoto.src}
              srcSet={roundPhoto.srcSet}
              sizes={sizes}
              alt={alt}
              loading={eager ? "eager" : "lazy"}
              {...(eager ? ({ fetchpriority: "high" } as object) : {})} /* React 18 knows only the lowercase attribute */
              decoding="async"
              draggable={false}
              onLoad={onLoad}
              onError={onError}
            />
          )}
          {product && status !== "off" && hasLoafPhoto && loafSeen && loafPhoto && (
            <img
              className="loafimg"
              src={loafPhoto.src}
              srcSet={loafPhoto.srcSet}
              sizes="(min-width: 900px) 20rem, 42vw"
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          )}
        </div>
        <i className="cake__sheen" aria-hidden="true" />
        <i className="cake__rim" aria-hidden="true" />
      </div>
    </div>
  );
});
